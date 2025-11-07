'use server';

import { auth } from '@clerk/nextjs/server';
import { createClient, createServiceClient } from '@/lib/clients/supabase';
import { enqueueSummaryJob, isQueueAvailable } from '@/lib/queue/summary-queue';
import { getUserByClerkId } from '@/lib/data/users';
import { getCachedSummary } from '@/lib/data/summaries';
import { requestSummarySchema } from '@/lib/validations/summary.schema';
import { SUBSCRIPTION_LIMITS, AI_CONFIG } from '@/lib/constants';
import type { SummaryRequestResult } from '@/lib/types';

/**
 * Request an AI summary for a book
 * Returns either an immediate cached result or a job ID for polling
 */
export async function requestSummary(
  userBookId: string,
  summaryLength: 'short' | 'medium' | 'long'
): Promise<SummaryRequestResult> {
  try {
    const { userId } = await auth();
    if (!userId) {
      throw new Error('Unauthorized');
    }

    // Validate input
    const validated = requestSummarySchema.parse({ userBookId, summaryLength });

    const supabase = createClient();
    const serviceClient = createServiceClient();
    const user = await getUserByClerkId(userId);

    // 1. Get current month usage
    const currentMonth = new Date().toISOString().slice(0, 7) + '-01'; // "2024-01-01"

    const { data: usage } = await supabase
      .from('usage_periods')
      .select('summary_count')
      .eq('user_id', user.id)
      .eq('period', currentMonth)
      .single();

    const currentUsage = usage?.summary_count || 0;

    const limits = {
      free: SUBSCRIPTION_LIMITS.free.maxSummariesPerMonth,
      basic: SUBSCRIPTION_LIMITS.basic.maxSummariesPerMonth,
      premium: SUBSCRIPTION_LIMITS.premium.maxSummariesPerMonth,
    };

    if (currentUsage >= limits[user.subscription_tier]) {
      throw new Error(
        `Monthly summary limit reached (${limits[user.subscription_tier]}). Upgrade to generate more.`
      );
    }

    // 2. Get book and chapter info
    const { data: userBook } = await supabase
      .from('user_books')
      .select(
        `
        current_chapter,
        user_notes,
        books (id, title, authors, description)
      `
      )
      .eq('id', validated.userBookId)
      .eq('user_id', user.id)
      .single();

    if (!userBook) {
      throw new Error('Book not found');
    }

    if (userBook.current_chapter === 0) {
      throw new Error('No chapters read yet. Update your progress first.');
    }

    const chapterRange = `1-${userBook.current_chapter}`;

    // 3. Check cache for existing summary
    const cachedSummary = await getCachedSummary(
      userBook.books.id,
      chapterRange,
      validated.summaryLength,
      AI_CONFIG.promptVersion
    );

    if (cachedSummary) {
      // Use cached summary, still increment counter
      await serviceClient.rpc('increment_usage', {
        p_user_id: user.id,
        p_period: currentMonth,
      });

      await serviceClient.from('user_summaries').insert({
        user_id: user.id,
        user_book_id: validated.userBookId,
        summary_cache_id: cachedSummary.id,
      });

      return {
        type: 'immediate' as const,
        summary: cachedSummary.content,
      };
    }

    // 4. Check if queue is available
    if (!isQueueAvailable()) {
      throw new Error(
        'Summary queue is not configured. Please add UPSTASH_REDIS credentials to enable AI summaries.'
      );
    }

    // 5. Create job and enqueue
    const { data: job } = await serviceClient
      .from('summary_jobs')
      .insert({
        user_book_id: validated.userBookId,
        user_id: user.id,
        chapter_range: chapterRange,
        summary_length: validated.summaryLength,
        status: 'pending',
      })
      .select('id')
      .single();

    if (!job) {
      throw new Error('Failed to create summary job');
    }

    await enqueueSummaryJob({
      jobId: job.id,
      userBookId: validated.userBookId,
      userId: user.id,
      chapterRange,
      summaryLength: validated.summaryLength,
    });

    return {
      type: 'queued' as const,
      jobId: job.id,
    };
  } catch (error) {
    console.error('Error in requestSummary:', error);
    throw error;
  }
}
