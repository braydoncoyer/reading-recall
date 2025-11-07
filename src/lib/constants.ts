/**
 * Application-wide constants and configuration values
 */

// Subscription tier limits
export const SUBSCRIPTION_LIMITS = {
  free: {
    maxBooks: Number(process.env.MAX_BOOKS_FREE) || 3,
    maxSummariesPerMonth: Number(process.env.MAX_SUMMARIES_FREE) || 3,
  },
  basic: {
    maxBooks: Infinity,
    maxSummariesPerMonth: Number(process.env.MAX_SUMMARIES_BASIC) || 15,
  },
  premium: {
    maxBooks: Infinity,
    maxSummariesPerMonth: Infinity,
  },
} as const;

// Subscription tier types
export type SubscriptionTier = 'free' | 'basic' | 'premium';

// Reading status types
export type ReadingStatus = 'reading' | 'completed' | 'want_to_read';

// Summary length options
export type SummaryLength = 'short' | 'medium' | 'long';

// Summary word counts for AI prompts
export const SUMMARY_WORD_COUNTS = {
  short: 150,
  medium: 400,
  long: 800,
} as const;

// AI configuration
export const AI_CONFIG = {
  model: 'gpt-4o-mini',
  promptVersion: Number(process.env.PROMPT_VERSION) || 1,
  temperature: 0.7,
} as const;

// Job statuses
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

// API configuration
export const API_CONFIG = {
  googleBooksBaseUrl: 'https://www.googleapis.com/books/v1/volumes',
  googleBooksApiKey: process.env.GOOGLE_BOOKS_API_KEY,
  maxSearchResults: 20,
} as const;

// Cache durations (in seconds)
export const CACHE_DURATIONS = {
  bookSearch: 3600, // 1 hour
  popularBooks: 86400, // 24 hours
  bookDetails: 86400, // 24 hours
} as const;

// Subscription pricing (in USD)
export const SUBSCRIPTION_PRICING = {
  basic: 4.99,
  premium: 9.99,
} as const;
