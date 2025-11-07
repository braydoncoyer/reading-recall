import type { SubscriptionTier, ReadingStatus, SummaryLength, JobStatus } from './constants';

/**
 * Database table types (matching Supabase schema)
 */

export interface User {
  id: string;
  clerk_user_id: string;
  email: string;
  subscription_tier: SubscriptionTier;
  created_at: string;
  updated_at: string;
}

export interface UsagePeriod {
  id: string;
  user_id: string;
  period: string; // Date string in format 'YYYY-MM-01'
  summary_count: number;
  created_at: string;
}

export interface Book {
  id: string; // Google Books ID
  title: string;
  authors: string[];
  cover_url: string | null;
  description: string | null;
  publisher: string | null;
  published_date: string | null;
  page_count: number | null;
  google_books_data: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export interface UserBook {
  id: string;
  user_id: string;
  book_id: string;
  current_chapter: number;
  total_chapters: number | null;
  status: ReadingStatus;
  user_notes: string | null;
  added_at: string;
  updated_at: string;
  last_read_at: string | null;
  books?: Book;
}

export interface SummaryJob {
  id: string;
  user_book_id: string;
  user_id: string;
  chapter_range: string;
  summary_length: SummaryLength;
  status: JobStatus;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface SummaryCache {
  id: string;
  book_id: string;
  chapter_range: string;
  summary_length: SummaryLength;
  content: string;
  prompt_version: number;
  created_at: string;
}

export interface UserSummary {
  id: string;
  user_id: string;
  user_book_id: string;
  summary_cache_id: string | null;
  job_id: string | null;
  created_at: string;
  summary_cache?: SummaryCache;
}

export interface SubscriptionHistory {
  id: string;
  user_id: string;
  from_tier: SubscriptionTier | null;
  to_tier: SubscriptionTier;
  changed_at: string;
  reason: string | null;
}

/**
 * Google Books API types
 */

export interface GoogleBooksVolumeInfo {
  title: string;
  authors?: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  pageCount?: number;
  categories?: string[];
  imageLinks?: {
    smallThumbnail?: string;
    thumbnail?: string;
  };
}

export interface GoogleBooksVolume {
  id: string;
  volumeInfo: GoogleBooksVolumeInfo;
}

export interface GoogleBooksSearchResponse {
  kind: string;
  totalItems: number;
  items?: GoogleBooksVolume[];
}

/**
 * Queue job payload types
 */

export interface SummaryQueuePayload {
  jobId: string;
  userBookId: string;
  userId: string;
  chapterRange: string;
  summaryLength: SummaryLength;
}

/**
 * Server action response types
 */

export type SummaryRequestResult =
  | {
      type: 'immediate';
      summary: string;
    }
  | {
      type: 'queued';
      jobId: string;
    };

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}
