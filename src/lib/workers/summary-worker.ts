import { createServiceClient } from '@/lib/clients/supabase';
import { dequeueSummaryJob } from '@/lib/queue/summary-queue';
import { generateBookSummary } from '@/lib/clients/openai';
import { AI_CONFIG } from '@/lib/constants';

/**
 * Process a single summary job from the queue
 */
export async function processSummaryQueue() {
  const job = await dequeueSummaryJob();

  if (!job) {
    return; // Queue is empty
  }

  const supabase = createServiceClient();

  try {
    console.log(`Processing summary job: ${job.jobId}`);

    // Update job status to processing
    await supabase
      .from('summary_jobs')
      .update({ status: 'processing', started_at: new Date().toISOString() })
      .eq('id', job.jobId);

    // Get book and user notes
    const { data: userBook } = await supabase
      .from('user_books')
      .select(
        `
        user_notes,
        books (id, title, authors, description)
      `
      )
      .eq('id', job.userBookId)
      .single();

    if (!userBook) {
      throw new Error('Book not found');
    }

    // Generate summary with OpenAI
    const summary = await generateBookSummary({
      bookTitle: userBook.books.title,
      authors: userBook.books.authors || [],
      description: userBook.books.description,
      userNotes: userBook.user_notes,
      chapterRange: job.chapterRange,
      summaryLength: job.summaryLength,
    });

    // Cache summary
    const { data: cachedSummary } = await supabase
      .from('summary_cache')
      .insert({
        book_id: userBook.books.id,
        chapter_range: job.chapterRange,
        summary_length: job.summaryLength,
        content: summary,
        prompt_version: AI_CONFIG.promptVersion,
      })
      .select('id')
      .single();

    if (!cachedSummary) {
      throw new Error('Failed to cache summary');
    }

    // Create user summary link
    await supabase.from('user_summaries').insert({
      user_id: job.userId,
      user_book_id: job.userBookId,
      summary_cache_id: cachedSummary.id,
      job_id: job.jobId,
    });

    // Mark job as completed
    await supabase
      .from('summary_jobs')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', job.jobId);

    // Increment usage (atomic)
    const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
    await supabase.rpc('increment_usage', {
      p_user_id: job.userId,
      p_period: currentMonth,
    });

    console.log(`Summary job ${job.jobId} completed successfully`);
  } catch (error) {
    console.error('Summary generation failed:', error);

    await supabase
      .from('summary_jobs')
      .update({
        status: 'failed',
        error_message: error instanceof Error ? error.message : 'Unknown error',
        completed_at: new Date().toISOString(),
      })
      .eq('id', job.jobId);
  }
}

/**
 * Run worker continuously (for deployment as a separate process or cron)
 * This is not used in development, but can be deployed as a worker process
 */
export async function runWorker() {
  console.log('Summary worker started');

  while (true) {
    try {
      await processSummaryQueue();
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait 1 second between jobs
    } catch (error) {
      console.error('Worker error:', error);
      await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds on error
    }
  }
}

// Start worker if in worker mode
if (process.env.WORKER_MODE === 'true') {
  runWorker();
}
