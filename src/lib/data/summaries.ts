'use server';
import { createClient } from '@/lib/clients/supabase';
import { cache } from 'react';
import type { UserSummary, SummaryJob, SummaryCache } from '@/lib/types';

/**
 * Get all summaries for a user
 */
export const getUserSummaries = cache(async (userId: string, limit: number = 20) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('user_summaries')
    .select(`
      id,
      created_at,
      user_book_id,
      summary_cache (
        id,
        content,
        chapter_range,
        summary_length,
        prompt_version
      ),
      user_books (
        id,
        current_chapter,
        books (
          id,
          title,
          authors,
          cover_url
        )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching user summaries:', error);
    throw error;
  }

  return data;
});

/**
 * Get a specific summary by ID
 */
export const getSummaryById = cache(async (summaryId: string, userId: string) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('user_summaries')
    .select(`
      id,
      created_at,
      summary_cache (
        id,
        content,
        chapter_range,
        summary_length
      ),
      user_books (
        current_chapter,
        books (
          id,
          title,
          authors
        )
      )
    `)
    .eq('id', summaryId)
    .eq('user_id', userId)
    .single();

  if (error) {
    console.error('Error fetching summary:', error);
    throw error;
  }

  return data;
});

/**
 * Get cached summary if it exists
 */
export const getCachedSummary = cache(
  async (
    bookId: string,
    chapterRange: string,
    summaryLength: string,
    promptVersion: number
  ) => {
    const supabase = createClient();

    const { data, error } = await supabase
      .from('summary_cache')
      .select('id, content')
      .eq('book_id', bookId)
      .eq('chapter_range', chapterRange)
      .eq('summary_length', summaryLength)
      .eq('prompt_version', promptVersion)
      .single();

    if (error) {
      // If not found, return null
      if (error.code === 'PGRST116') {
        return null;
      }
      console.error('Error fetching cached summary:', error);
      throw error;
    }

    return data as SummaryCache;
  }
);

/**
 * Get summary job by ID
 */
export const getSummaryJobById = cache(async (jobId: string) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('summary_jobs')
    .select('*')
    .eq('id', jobId)
    .single();

  if (error) {
    console.error('Error fetching summary job:', error);
    throw error;
  }

  return data as SummaryJob;
});

/**
 * Get pending summary jobs (for worker)
 */
export const getPendingSummaryJobs = async (limit: number = 10) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('summary_jobs')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) {
    console.error('Error fetching pending jobs:', error);
    throw error;
  }

  return data as SummaryJob[];
};

/**
 * Get user's recent summary jobs
 */
export const getUserSummaryJobs = cache(async (userId: string, limit: number = 10) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('summary_jobs')
    .select(`
      id,
      status,
      chapter_range,
      summary_length,
      created_at,
      completed_at,
      error_message,
      user_books (
        books (
          title,
          authors
        )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching user summary jobs:', error);
    throw error;
  }

  return data;
});
