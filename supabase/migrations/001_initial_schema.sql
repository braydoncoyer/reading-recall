-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Custom types
CREATE TYPE subscription_tier AS ENUM ('free', 'basic', 'premium');
CREATE TYPE reading_status AS ENUM ('reading', 'completed', 'want_to_read');
CREATE TYPE job_status AS ENUM ('pending', 'processing', 'completed', 'failed');

-- Users table (synced from Clerk)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  subscription_tier subscription_tier DEFAULT 'free',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Monthly usage tracking (separate table for easy reset)
CREATE TABLE usage_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  period DATE NOT NULL, -- First day of month (e.g., '2024-01-01')
  summary_count INTEGER DEFAULT 0 CHECK (summary_count >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, period)
);

-- Books master table (from Google Books API)
CREATE TABLE books (
  id TEXT PRIMARY KEY, -- Google Books ID
  title TEXT NOT NULL,
  authors TEXT[] NOT NULL DEFAULT '{}',
  cover_url TEXT,
  description TEXT,
  publisher TEXT,
  published_date TEXT,
  page_count INTEGER,
  google_books_data JSONB, -- Cache full API response
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User's library
CREATE TABLE user_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
  current_chapter INTEGER DEFAULT 0 CHECK (current_chapter >= 0),
  total_chapters INTEGER CHECK (total_chapters > 0),
  status reading_status DEFAULT 'reading',
  user_notes TEXT, -- User's chapter notes/highlights for AI summaries
  added_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_read_at TIMESTAMPTZ,
  UNIQUE(user_id, book_id)
);

-- Summary generation jobs (for queue system)
CREATE TABLE summary_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_book_id UUID REFERENCES user_books(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  chapter_range TEXT NOT NULL,
  summary_length TEXT NOT NULL CHECK (summary_length IN ('short', 'medium', 'long')),
  status job_status DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- Cached summaries (separated from user requests)
CREATE TABLE summary_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
  chapter_range TEXT NOT NULL,
  summary_length TEXT NOT NULL,
  content TEXT NOT NULL,
  prompt_version INTEGER NOT NULL, -- Critical for invalidation
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(book_id, chapter_range, summary_length, prompt_version)
);

-- User's summaries (links to cache)
CREATE TABLE user_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  user_book_id UUID REFERENCES user_books(id) ON DELETE CASCADE,
  summary_cache_id UUID REFERENCES summary_cache(id),
  job_id UUID REFERENCES summary_jobs(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Subscription history audit
CREATE TABLE subscription_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  from_tier subscription_tier,
  to_tier subscription_tier NOT NULL,
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  reason TEXT
);

-- Indexes for performance
CREATE INDEX idx_users_clerk_id ON users(clerk_user_id);
CREATE INDEX idx_users_subscription ON users(subscription_tier);
CREATE INDEX idx_usage_periods_user_period ON usage_periods(user_id, period);
CREATE INDEX idx_user_books_user_status ON user_books(user_id, status);
CREATE INDEX idx_user_books_user_updated ON user_books(user_id, updated_at DESC);
CREATE INDEX idx_summary_jobs_status ON summary_jobs(status, created_at);
CREATE INDEX idx_summary_jobs_user ON summary_jobs(user_id, status);
CREATE INDEX idx_summary_cache_lookup ON summary_cache(book_id, chapter_range, summary_length, prompt_version);
CREATE INDEX idx_user_summaries_user ON user_summaries(user_id, created_at DESC);

-- Row Level Security (RLS)
ALTER TABLE user_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE summary_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_periods ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own books"
  ON user_books FOR SELECT
  USING (user_id IN (SELECT id FROM users WHERE clerk_user_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can modify their own books"
  ON user_books FOR ALL
  USING (user_id IN (SELECT id FROM users WHERE clerk_user_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can view their own summaries"
  ON user_summaries FOR SELECT
  USING (user_id IN (SELECT id FROM users WHERE clerk_user_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can view their own jobs"
  ON summary_jobs FOR SELECT
  USING (user_id IN (SELECT id FROM users WHERE clerk_user_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can view their own usage"
  ON usage_periods FOR SELECT
  USING (user_id IN (SELECT id FROM users WHERE clerk_user_id = auth.jwt() ->> 'sub'));

-- Atomic usage increment function
CREATE OR REPLACE FUNCTION increment_usage(p_user_id UUID, p_period DATE)
RETURNS VOID AS $$
BEGIN
  INSERT INTO usage_periods (user_id, period, summary_count)
  VALUES (p_user_id, p_period, 1)
  ON CONFLICT (user_id, period)
  DO UPDATE SET summary_count = usage_periods.summary_count + 1;
END;
$$ LANGUAGE plpgsql;
