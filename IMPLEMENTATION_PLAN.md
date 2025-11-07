# ReadingRecall Implementation Plan

**Last Updated**: 2025-11-07
**Status**: Phase 3 Complete - AI Summary System Implemented ✅
**Timeline**: 50 days (realistic estimate)

## Implementation Progress

✅ **Phase 0: Foundation & Architecture** - COMPLETE
- Dependencies installed
- Project structure created
- Environment variables configured
- Middleware with Clerk authentication and rate limiting

✅ **Phase 1: Authentication & Enhanced Database** - COMPLETE
- Supabase database schema created and migrated
- Clerk authentication integrated
- User auto-sync implemented (webhook ready for production)
- Data access layer with React cache
- RLS policies created (JWT integration pending for production)

✅ **Phase 2: Book Search & Library** - COMPLETE
- Google Books API integration
- Book search and display
- Add books to library with tier limits
- Bookshelf with status filters
- Progress tracking
- Auth pages (sign-in/sign-up)

✅ **Phase 3: AI Summary with Queue System** - COMPLETE
- Summary request validation
- Redis-based queue system
- OpenAI GPT-4o-mini integration
- Background worker for processing
- Job status polling API
- Book detail page with progress tracker
- Summary caching for instant results
- Usage tracking by subscription tier

⏳ **Phase 4: Subscription & Billing** - NOT STARTED
⏳ **Phase 5: Polish & Premium Features** - NOT STARTED

**Next Steps:** See `NEXT_STEPS.md` for testing Phase 3 and setup instructions

---

## Table of Contents
1. [Critical Design Decisions](#critical-design-decisions)
2. [Phase 0: Foundation & Architecture](#phase-0-foundation--architecture-days-1-4)
3. [Phase 1: Authentication & Database](#phase-1-authentication--enhanced-database-days-5-10)
4. [Phase 2: Book Search & Library](#phase-2-book-search--library-days-11-18)
5. [Phase 3: AI Summary with Queue System](#phase-3-ai-summary-with-queue-system-days-19-30)
6. [Phase 4: Subscription & Billing](#phase-4-subscription--billing-days-31-38)
7. [Phase 5: Polish & Premium Features](#phase-5-polish-premium-features--deployment-days-39-50)
8. [Deployment Checklist](#deployment-checklist)

---

## Critical Design Decisions

### Content Source Strategy (BLOCKER RESOLVED)
**Problem**: Google Books API doesn't provide full book text for copyrighted books.

**Solution**: Users provide their own chapter notes/highlights in `user_books.user_notes` field. AI generates summaries based on:
- User's personal notes
- Book metadata from Google Books (title, description, author)
- User's chapter progress

**Alternative Options**:
- Start with public domain books only
- Partner with publishers for content access
- Pivot to "reading journal summarizer" instead of "book summarizer"

### AI Model Selection
- **Model**: GPT-4o-mini (not GPT-4o)
- **Rationale**: 16x cheaper ($0.00135 vs $0.0225 per summary)
- **Cost Analysis**:
  - Basic tier: $4.99/month for 15 summaries
  - Cost: 15 × $0.00135 = $0.02025
  - Margin: $4.97 (99.6%) - highly profitable
  - Premium tier: Unlimited summaries still profitable with reasonable usage

### Architecture Patterns
- **Server Components** by default (Next.js 16 App Router)
- **Server Actions** for mutations with Zod validation
- **Data Access Layer** (`lib/data/`) separated from actions
- **Queue System** (Upstash Redis) for AI summary generation
- **Atomic Operations** for quota management (PostgreSQL functions)

---

## Phase 0: Foundation & Architecture (Days 1-4)

### Dependencies Installation

```bash
npm install @clerk/nextjs
npm install @supabase/supabase-js
npm install openai
npm install @upstash/redis @upstash/ratelimit
npm install zod
npm install sonner
npm install jspdf react-pdf
npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu
```

### Project Structure

```
src/
  app/
    (auth)/
      sign-in/[[...sign-in]]/page.tsx
      sign-up/[[...sign-up]]/page.tsx
    (dashboard)/
      layout.tsx
      page.tsx                          # Home with search + popular books
      search/page.tsx                   # Book search results
      bookshelf/page.tsx                # User's library
      book/[id]/page.tsx                # Book detail with AI summary
      settings/
        subscription/page.tsx           # Subscription management
    api/
      webhooks/
        clerk/route.ts                  # Clerk webhook handler
      summaries/
        [jobId]/route.ts                # Check summary job status
      cron/
        reset-usage/route.ts            # Monthly reset job
  lib/
    data/                               # Data access layer (queries)
      books.ts
      users.ts
      summaries.ts
    clients/                            # External API clients
      supabase.ts
      openai.ts
      google-books.ts
      redis.ts
    validations/                        # Zod schemas
      book.schema.ts
      summary.schema.ts
    queue/                              # Queue management
      summary-queue.ts
    types.ts
    constants.ts
  actions/                              # Server actions (thin layer)
    books.ts
    summaries.ts
    user.ts
  components/
    ui/                                 # Reusable UI components
    book-card.tsx
    book-search-card.tsx
    book-grid.tsx
    summary-generator.tsx
    chapter-tracker.tsx
  workers/
    summary-worker.ts                   # Background worker
  middleware.ts                         # Clerk + rate limiting
```

### Environment Variables

```bash
# Clerk Authentication & Billing
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CLERK_WEBHOOK_SECRET=

# Supabase Database
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# OpenAI (using GPT-4o-mini)
OPENAI_API_KEY=

# Google Books API
GOOGLE_BOOKS_API_KEY=

# Upstash Redis (for queues & rate limiting)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Vercel Cron
CRON_SECRET=

# App Configuration
PROMPT_VERSION=1
MAX_BOOKS_FREE=3
MAX_SUMMARIES_FREE=3
MAX_SUMMARIES_BASIC=15
```

### MCP Setup (Model Context Protocol)

This project leverages MCPs to enable Claude Code to directly interact with Supabase and Vercel, streamlining the development workflow.

**Supabase MCP Configuration**

The Supabase MCP should be configured to connect to your Supabase project. This allows Claude Code to:
- Execute SQL queries and migrations directly
- Create and modify tables without manual SQL execution
- Query data for debugging and testing
- Manage RLS policies and database functions
- View table schemas and relationships

**Setup Steps**:
1. Ensure Supabase MCP is installed and configured in your Claude Code environment
2. Provide Supabase project URL and service role key
3. Claude can then run migrations from Phase 1 directly via MCP

**Vercel MCP Configuration**

The Vercel MCP enables Claude Code to:
- Deploy the application directly from the conversation
- Manage environment variables in Vercel dashboard
- View deployment logs and build status
- Configure Vercel Cron jobs
- Monitor production performance

**Setup Steps**:
1. Ensure Vercel MCP is installed and configured in your Claude Code environment
2. Link to your Vercel account and project
3. Claude can then deploy, configure, and monitor without manual intervention

**Development Workflow Benefits**:

With MCPs configured, the implementation workflow becomes:
1. **Phase 1**: Claude creates database schema and runs migrations via Supabase MCP
2. **Phase 2-5**: Claude writes code, commits changes, and you can ask Claude to deploy via Vercel MCP
3. **Throughout**: Claude can query database to verify data, check deployment status, and update environment variables

**Example MCP Usage**:
```
User: "Create the users table in Supabase"
Claude: [Uses Supabase MCP to execute CREATE TABLE statement]

User: "Deploy to Vercel and add the OPENAI_API_KEY env variable"
Claude: [Uses Vercel MCP to deploy and add environment variable]

User: "Check if the deployment succeeded"
Claude: [Uses Vercel MCP to check deployment logs]
```

This tight integration significantly reduces context switching and manual operations during development.

### Middleware Setup (Rate Limiting)

**File**: `src/middleware.ts`

```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();
const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '10 s'),
});

const isProtectedRoute = createRouteMatcher([
  '/bookshelf(.*)',
  '/book(.*)',
  '/search(.*)',
  '/settings(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();

    // Rate limit authenticated routes
    const { userId } = await auth();
    if (userId) {
      const { success } = await ratelimit.limit(userId);

      if (!success) {
        return new Response('Too Many Requests', { status: 429 });
      }
    }
  }
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};
```

---

## Phase 1: Authentication & Enhanced Database (Days 5-10)

### Database Schema (Supabase)

**File**: `supabase/migrations/001_initial_schema.sql`

```sql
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
```

### Clerk Webhook Handler (with Idempotency)

**File**: `src/app/api/webhooks/clerk/route.ts`

```typescript
import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { createClient } from '@/lib/clients/supabase';
import { redis } from '@/lib/clients/redis';

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  const headerPayload = headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Missing webhook headers', { status: 400 });
  }

  const body = await req.text();

  const wh = new Webhook(WEBHOOK_SECRET);
  let evt;

  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
  } catch (err) {
    console.error('Webhook verification failed:', err);
    return new Response('Webhook verification failed', { status: 400 });
  }

  // Idempotency check
  const idempotencyKey = `webhook:${svix_id}`;
  const alreadyProcessed = await redis.get(idempotencyKey);

  if (alreadyProcessed) {
    console.log('Webhook already processed:', svix_id);
    return new Response('Already processed', { status: 200 });
  }

  const supabase = createClient();

  try {
    switch (evt.type) {
      case 'user.created':
        await supabase.from('users').insert({
          clerk_user_id: evt.data.id,
          email: evt.data.email_addresses[0].email_address,
          subscription_tier: 'free'
        });
        break;

      case 'subscription.created':
      case 'subscription.updated':
        const tier = evt.data.plan.name.toLowerCase();

        const { data: user } = await supabase
          .from('users')
          .select('subscription_tier')
          .eq('clerk_user_id', evt.data.user_id)
          .single();

        await supabase
          .from('users')
          .update({ subscription_tier: tier })
          .eq('clerk_user_id', evt.data.user_id);

        // Log subscription change
        await supabase.from('subscription_history').insert({
          user_id: evt.data.user_id,
          from_tier: user?.subscription_tier,
          to_tier: tier,
          reason: evt.type
        });
        break;

      case 'subscription.deleted':
        await supabase
          .from('users')
          .update({ subscription_tier: 'free' })
          .eq('clerk_user_id', evt.data.user_id);

        await supabase.from('subscription_history').insert({
          user_id: evt.data.user_id,
          to_tier: 'free',
          reason: 'subscription.deleted'
        });
        break;
    }

    // Mark as processed (expire after 7 days)
    await redis.setex(idempotencyKey, 7 * 24 * 60 * 60, '1');

    return new Response('Webhook processed', { status: 200 });
  } catch (error) {
    console.error('Webhook processing error:', error);
    // Don't mark as processed so it can be retried
    return new Response('Processing failed', { status: 500 });
  }
}
```

### Data Access Layer

**File**: `src/lib/data/books.ts`

```typescript
'use server'
import { createClient } from '@/lib/clients/supabase';
import { cache } from 'react';

// React cache for deduplication within request
export const getUserBooks = cache(async (userId: string, status?: string) => {
  const supabase = createClient();

  let query = supabase
    .from('user_books')
    .select(`
      id,
      current_chapter,
      total_chapters,
      status,
      updated_at,
      last_read_at,
      books (
        id,
        title,
        authors,
        cover_url,
        description
      )
    `)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
});

export const getBookWithProgress = cache(async (userBookId: string, userId: string) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('user_books')
    .select(`
      *,
      books (*)
    `)
    .eq('id', userBookId)
    .eq('user_id', userId)
    .single();

  if (error) throw error;
  return data;
});

export const getUserByClerkId = cache(async (clerkUserId: string) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('clerk_user_id', clerkUserId)
    .single();

  if (error) throw error;
  return data;
});
```

---

## Phase 2: Book Search & Library (Days 11-18)

### Input Validation Schemas

**File**: `src/lib/validations/book.schema.ts`

```typescript
import { z } from 'zod';

export const addBookSchema = z.object({
  bookId: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  totalChapters: z.number().int().positive().max(1000),
  userNotes: z.string().max(10000).optional()
});

export const updateProgressSchema = z.object({
  userBookId: z.string().uuid(),
  currentChapter: z.number().int().nonnegative(),
  userNotes: z.string().max(10000).optional()
});

export const searchQuerySchema = z.object({
  query: z.string().min(1).max(200)
});
```

### Google Books API Client

**File**: `src/lib/clients/google-books.ts`

```typescript
const GOOGLE_BOOKS_API_KEY = process.env.GOOGLE_BOOKS_API_KEY;
const BASE_URL = 'https://www.googleapis.com/books/v1/volumes';

export async function searchBooks(query: string) {
  const response = await fetch(
    `${BASE_URL}?q=${encodeURIComponent(query)}&key=${GOOGLE_BOOKS_API_KEY}&maxResults=20`,
    { next: { revalidate: 3600 } } // Cache for 1 hour
  );

  if (!response.ok) {
    throw new Error('Failed to search books');
  }

  return response.json();
}

export async function getPopularBooks() {
  const response = await fetch(
    `${BASE_URL}?q=subject:fiction&orderBy=relevance&maxResults=20&key=${GOOGLE_BOOKS_API_KEY}`,
    { next: { revalidate: 86400 } } // Cache for 24 hours
  );

  if (!response.ok) {
    throw new Error('Failed to fetch popular books');
  }

  return response.json();
}

export async function getBookDetails(bookId: string) {
  const response = await fetch(
    `${BASE_URL}/${bookId}?key=${GOOGLE_BOOKS_API_KEY}`,
    { next: { revalidate: 86400 } }
  );

  if (!response.ok) {
    throw new Error('Failed to fetch book details');
  }

  return response.json();
}
```

### Server Actions (Book Operations)

**File**: `src/actions/books.ts`

```typescript
'use server'
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/clients/supabase';
import { addBookSchema, updateProgressSchema } from '@/lib/validations/book.schema';
import { getBookDetails } from '@/lib/clients/google-books';
import { revalidatePath } from 'next/cache';
import { getUserByClerkId } from '@/lib/data/books';

export async function addBookToLibrary(bookId: string, totalChapters: number, userNotes?: string) {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');

  // Validate input
  const validated = addBookSchema.parse({
    bookId,
    totalChapters,
    userNotes
  });

  const supabase = createClient();
  const user = await getUserByClerkId(userId);

  // Check limits for free tier (ATOMIC CHECK + INSERT)
  if (user.subscription_tier === 'free') {
    const { count } = await supabase
      .from('user_books')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    if (count && count >= 3) {
      throw new Error('Free tier limit: 3 books. Upgrade for unlimited books.');
    }
  }

  // Fetch book from Google Books and upsert
  const bookData = await getBookDetails(validated.bookId);

  await supabase
    .from('books')
    .upsert({
      id: validated.bookId,
      title: bookData.volumeInfo.title,
      authors: bookData.volumeInfo.authors || [],
      cover_url: bookData.volumeInfo.imageLinks?.thumbnail,
      description: bookData.volumeInfo.description,
      publisher: bookData.volumeInfo.publisher,
      published_date: bookData.volumeInfo.publishedDate,
      page_count: bookData.volumeInfo.pageCount,
      google_books_data: bookData
    }, { onConflict: 'id' });

  // Add to user's library (UNIQUE constraint prevents duplicates)
  const { error } = await supabase
    .from('user_books')
    .insert({
      user_id: user.id,
      book_id: validated.bookId,
      total_chapters: validated.totalChapters,
      user_notes: validated.userNotes,
      status: 'reading'
    });

  if (error) {
    if (error.code === '23505') { // Unique violation
      throw new Error('Book already in your library');
    }
    throw error;
  }

  revalidatePath('/bookshelf');
  return { success: true };
}

export async function updateChapterProgress(userBookId: string, currentChapter: number, userNotes?: string) {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');

  const validated = updateProgressSchema.parse({
    userBookId,
    currentChapter,
    userNotes
  });

  const supabase = createClient();
  const user = await getUserByClerkId(userId);

  const { error } = await supabase
    .from('user_books')
    .update({
      current_chapter: validated.currentChapter,
      user_notes: validated.userNotes,
      last_read_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('id', validated.userBookId)
    .eq('user_id', user.id);

  if (error) throw error;

  revalidatePath(`/book/${userBookId}`);
  return { success: true };
}

export async function markBookAsRead(bookId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');

  const supabase = createClient();
  const user = await getUserByClerkId(userId);

  const { error } = await supabase
    .from('user_books')
    .update({ status: 'completed' })
    .eq('book_id', bookId)
    .eq('user_id', user.id);

  if (error) throw error;

  revalidatePath('/bookshelf');
  return { success: true };
}
```

### Home/Dashboard Page

**File**: `src/app/(dashboard)/page.tsx`

```typescript
import { Suspense } from 'react';
import { getPopularBooks } from '@/lib/clients/google-books';
import { BookGrid } from '@/components/book-grid';
import { SearchBar } from '@/components/search-bar';

export const revalidate = 3600; // Revalidate every hour

export default async function HomePage() {
  const popularBooks = await getPopularBooks();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto mb-12">
        <h1 className="text-4xl font-bold mb-4 text-center">
          Welcome to ReadingRecall
        </h1>
        <p className="text-center text-zinc-600 dark:text-zinc-400 mb-8">
          Track your reading progress and get AI-powered summaries
        </p>
        <SearchBar />
      </div>

      <div>
        <h2 className="text-2xl font-semibold mb-6">Popular Books</h2>
        <Suspense fallback={<BookGridSkeleton />}>
          <BookGrid books={popularBooks.items} />
        </Suspense>
      </div>
    </div>
  );
}
```

### Search Results Page

**File**: `src/app/(dashboard)/search/page.tsx`

```typescript
import { searchBooks } from '@/lib/clients/google-books';
import { BookSearchCard } from '@/components/book-search-card';
import { Suspense } from 'react';

export default async function SearchPage({
  searchParams
}: {
  searchParams: { q: string }
}) {
  if (!searchParams.q) {
    return <div>No search query provided</div>;
  }

  const results = await searchBooks(searchParams.q);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-2">Search Results</h1>
      <p className="text-zinc-600 dark:text-zinc-400 mb-8">
        Found {results.totalItems} results for "{searchParams.q}"
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {results.items?.map((book: any) => (
          <BookSearchCard key={book.id} book={book} />
        ))}
      </div>
    </div>
  );
}
```

### Bookshelf Page

**File**: `src/app/(dashboard)/bookshelf/page.tsx`

```typescript
import { auth } from '@clerk/nextjs/server';
import { getUserBooks, getUserByClerkId } from '@/lib/data/books';
import { BookCard } from '@/components/book-card';
import { Suspense } from 'react';

export default async function BookshelfPage({
  searchParams
}: {
  searchParams: { status?: string }
}) {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await getUserByClerkId(userId);
  const status = searchParams.status || 'all';
  const books = await getUserBooks(user.id, status);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My Bookshelf</h1>
        <div className="flex gap-2">
          <FilterButton status="all" current={status} />
          <FilterButton status="reading" current={status} />
          <FilterButton status="completed" current={status} />
        </div>
      </div>

      {books.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-xl text-zinc-600 dark:text-zinc-400">
            No books in your library yet. Start adding some!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {books.map((userBook) => (
            <BookCard key={userBook.id} userBook={userBook} />
          ))}
        </div>
      )}
    </div>
  );
}
```

---

## Phase 3: AI Summary with Queue System (Days 19-30)

### Queue System

**File**: `src/lib/queue/summary-queue.ts`

```typescript
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();

export async function enqueueSummaryJob(jobId: string, payload: {
  userBookId: string;
  userId: string;
  chapterRange: string;
  summaryLength: string;
}) {
  await redis.lpush('summary_queue', JSON.stringify({ jobId, ...payload }));
}

export async function dequeueSummaryJob() {
  const job = await redis.rpop('summary_queue');
  return job ? JSON.parse(job as string) : null;
}

export async function getQueueLength() {
  return await redis.llen('summary_queue');
}
```

### Summary Request Server Action

**File**: `src/actions/summaries.ts`

```typescript
'use server'
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/clients/supabase';
import { enqueueSummaryJob } from '@/lib/queue/summary-queue';
import { getUserByClerkId } from '@/lib/data/books';
import { z } from 'zod';

const generateSummarySchema = z.object({
  userBookId: z.string().uuid(),
  summaryLength: z.enum(['short', 'medium', 'long'])
});

export async function requestSummary(userBookId: string, summaryLength: 'short' | 'medium' | 'long') {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');

  // Validate input
  const validated = generateSummarySchema.parse({ userBookId, summaryLength });

  const supabase = createClient();
  const user = await getUserByClerkId(userId);

  // 1. Get current month usage (ATOMIC CHECK)
  const currentMonth = new Date().toISOString().slice(0, 7) + '-01'; // "2024-01-01"

  const { data: usage } = await supabase
    .from('usage_periods')
    .select('summary_count')
    .eq('user_id', user.id)
    .eq('period', currentMonth)
    .single();

  const currentUsage = usage?.summary_count || 0;

  const limits = {
    free: 3,
    basic: 15,
    premium: Infinity
  };

  if (currentUsage >= limits[user.subscription_tier]) {
    throw new Error(`Monthly summary limit reached (${limits[user.subscription_tier]}). Upgrade to generate more.`);
  }

  // 2. Get book and chapter info
  const { data: userBook } = await supabase
    .from('user_books')
    .select(`
      current_chapter,
      user_notes,
      books (id, title, authors, description)
    `)
    .eq('id', validated.userBookId)
    .eq('user_id', user.id)
    .single();

  if (!userBook) throw new Error('Book not found');
  if (userBook.current_chapter === 0) throw new Error('No chapters read yet. Update your progress first.');

  const chapterRange = `1-${userBook.current_chapter}`;

  // 3. Check cache for existing summary
  const { data: cachedSummary } = await supabase
    .from('summary_cache')
    .select('id, content')
    .eq('book_id', userBook.books.id)
    .eq('chapter_range', chapterRange)
    .eq('summary_length', validated.summaryLength)
    .eq('prompt_version', Number(process.env.PROMPT_VERSION))
    .single();

  if (cachedSummary) {
    // Use cached summary, still increment counter
    await supabase.rpc('increment_usage', {
      p_user_id: user.id,
      p_period: currentMonth
    });

    await supabase.from('user_summaries').insert({
      user_id: user.id,
      user_book_id: validated.userBookId,
      summary_cache_id: cachedSummary.id
    });

    return {
      type: 'immediate' as const,
      summary: cachedSummary.content
    };
  }

  // 4. Create job and enqueue
  const { data: job } = await supabase
    .from('summary_jobs')
    .insert({
      user_book_id: validated.userBookId,
      user_id: user.id,
      chapter_range: chapterRange,
      summary_length: validated.summaryLength,
      status: 'pending'
    })
    .select('id')
    .single();

  if (!job) throw new Error('Failed to create summary job');

  await enqueueSummaryJob(job.id, {
    userBookId: validated.userBookId,
    userId: user.id,
    chapterRange,
    summaryLength: validated.summaryLength
  });

  return {
    type: 'queued' as const,
    jobId: job.id
  };
}
```

### Background Worker

**File**: `src/lib/workers/summary-worker.ts`

```typescript
import { createClient } from '@/lib/clients/supabase';
import { dequeueSummaryJob } from '@/lib/queue/summary-queue';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function processSummaryQueue() {
  const job = await dequeueSummaryJob();
  if (!job) return;

  const supabase = createClient();

  try {
    // Update job status
    await supabase
      .from('summary_jobs')
      .update({ status: 'processing', started_at: new Date().toISOString() })
      .eq('id', job.jobId);

    // Get book and user notes
    const { data: userBook } = await supabase
      .from('user_books')
      .select(`
        user_notes,
        books (id, title, authors, description)
      `)
      .eq('id', job.userBookId)
      .single();

    if (!userBook) throw new Error('Book not found');

    // Generate summary with GPT-4o-mini (16x cheaper)
    const wordCounts = { short: 150, medium: 400, long: 800 };

    const prompt = `You are a helpful reading assistant. Generate a ${job.summaryLength} summary (approximately ${wordCounts[job.summaryLength]} words) for chapters ${job.chapterRange} of this book.

Book: "${userBook.books.title}" by ${userBook.books.authors?.join(', ')}

Reader's notes/highlights for these chapters:
${userBook.user_notes || 'No detailed notes provided'}

Book description:
${userBook.books.description}

Include:
- Key plot points and story developments
- Main characters and their relationships
- Important themes and conflicts
- Unresolved questions or cliffhangers

Write in an engaging, easy-to-read style that helps the reader quickly get back into the story.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // 16x cheaper than GPT-4o
      messages: [
        { role: 'system', content: 'You are a literary expert who helps readers resume reading after breaks.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: wordCounts[job.summaryLength] * 2,
      temperature: 0.7,
    });

    const summary = completion.choices[0]?.message?.content;

    if (!summary) throw new Error('No summary generated');

    // Cache summary
    const { data: cachedSummary } = await supabase
      .from('summary_cache')
      .insert({
        book_id: userBook.books.id,
        chapter_range: job.chapterRange,
        summary_length: job.summaryLength,
        content: summary,
        prompt_version: Number(process.env.PROMPT_VERSION)
      })
      .select('id')
      .single();

    if (!cachedSummary) throw new Error('Failed to cache summary');

    // Create user summary link
    await supabase.from('user_summaries').insert({
      user_id: job.userId,
      user_book_id: job.userBookId,
      summary_cache_id: cachedSummary.id,
      job_id: job.jobId
    });

    // Mark job as completed
    await supabase
      .from('summary_jobs')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('id', job.jobId);

    // Increment usage (atomic)
    const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
    await supabase.rpc('increment_usage', {
      p_user_id: job.userId,
      p_period: currentMonth
    });

    console.log(`Summary job ${job.jobId} completed successfully`);

  } catch (error) {
    console.error('Summary generation failed:', error);

    await supabase
      .from('summary_jobs')
      .update({
        status: 'failed',
        error_message: error instanceof Error ? error.message : 'Unknown error',
        completed_at: new Date().toISOString()
      })
      .eq('id', job.jobId);
  }
}

// Run worker continuously (deploy as separate process or Vercel Cron)
export async function runWorker() {
  console.log('Summary worker started');

  while (true) {
    try {
      await processSummaryQueue();
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second between jobs
    } catch (error) {
      console.error('Worker error:', error);
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds on error
    }
  }
}

// Start worker if in worker mode
if (process.env.WORKER_MODE === 'true') {
  runWorker();
}
```

### Job Status API Route

**File**: `src/app/api/summaries/[jobId]/route.ts`

```typescript
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/clients/supabase';
import { NextRequest } from 'next/server';

export async function GET(
  req: NextRequest,
  { params }: { params: { jobId: string } }
) {
  const { userId } = await auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const supabase = createClient();

  const { data: job } = await supabase
    .from('summary_jobs')
    .select(`
      status,
      error_message,
      created_at,
      completed_at,
      user_summaries (
        summary_cache (content)
      )
    `)
    .eq('id', params.jobId)
    .single();

  if (!job) return new Response('Not found', { status: 404 });

  return Response.json({
    status: job.status,
    content: job.user_summaries?.[0]?.summary_cache?.content,
    error: job.error_message,
    createdAt: job.created_at,
    completedAt: job.completed_at
  });
}
```

### Book Detail Page

**File**: `src/app/(dashboard)/book/[id]/page.tsx`

```typescript
import { auth } from '@clerk/nextjs/server';
import { getBookWithProgress, getUserByClerkId } from '@/lib/data/books';
import { SummaryGenerator } from '@/components/summary-generator';
import { ChapterTracker } from '@/components/chapter-tracker';
import Image from 'next/image';

export default async function BookDetailPage({ params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await getUserByClerkId(userId);
  const userBook = await getBookWithProgress(params.id, user.id);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Book Info */}
        <div className="lg:col-span-1">
          <Image
            src={userBook.books.cover_url || '/placeholder-book.png'}
            alt={userBook.books.title}
            width={300}
            height={450}
            className="w-full rounded-lg shadow-lg"
          />
          <h1 className="text-2xl font-bold mt-4">{userBook.books.title}</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            {userBook.books.authors?.join(', ')}
          </p>
          <p className="mt-4 text-sm">{userBook.books.description}</p>
        </div>

        {/* Progress & Summary */}
        <div className="lg:col-span-2 space-y-6">
          <ChapterTracker
            userBookId={userBook.id}
            currentChapter={userBook.current_chapter}
            totalChapters={userBook.total_chapters}
            userNotes={userBook.user_notes}
          />

          <SummaryGenerator
            userBookId={userBook.id}
            currentChapter={userBook.current_chapter}
            bookTitle={userBook.books.title}
          />
        </div>
      </div>
    </div>
  );
}
```

### Summary Generator Component

**File**: `src/components/summary-generator.tsx`

```typescript
'use client'
import { useState } from 'react';
import { requestSummary } from '@/actions/summaries';
import { toast } from 'sonner';

export function SummaryGenerator({
  userBookId,
  currentChapter,
  bookTitle
}: {
  userBookId: string;
  currentChapter: number;
  bookTitle: string;
}) {
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (currentChapter === 0) {
      toast.error('Please update your reading progress first');
      return;
    }

    setLoading(true);
    try {
      const result = await requestSummary(userBookId, length);

      if (result.type === 'immediate') {
        setSummary(result.summary);
        toast.success('Summary retrieved from cache');
        setLoading(false);
      } else {
        setJobId(result.jobId);
        toast.info('Generating summary... This may take a moment.');
        pollJobStatus(result.jobId);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate summary');
      setLoading(false);
    }
  };

  const pollJobStatus = async (jobId: string) => {
    let attempts = 0;
    const maxAttempts = 60; // 2 minutes max

    const interval = setInterval(async () => {
      attempts++;

      if (attempts > maxAttempts) {
        clearInterval(interval);
        setLoading(false);
        toast.error('Summary generation timed out. Please try again.');
        return;
      }

      try {
        const response = await fetch(`/api/summaries/${jobId}`);
        const data = await response.json();

        if (data.status === 'completed') {
          setSummary(data.content);
          setLoading(false);
          clearInterval(interval);
          toast.success('Summary generated!');
        } else if (data.status === 'failed') {
          setLoading(false);
          clearInterval(interval);
          toast.error('Summary generation failed: ' + (data.error || 'Unknown error'));
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 2000); // Poll every 2 seconds
  };

  return (
    <div className="bg-white dark:bg-zinc-900 p-6 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4">Get AI Summary</h2>

      {currentChapter > 0 ? (
        <>
          <p className="text-zinc-600 dark:text-zinc-400 mb-4">
            Generate a summary of chapters 1-{currentChapter} of {bookTitle}
          </p>

          <div className="flex gap-2 mb-4">
            {(['short', 'medium', 'long'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLength(l)}
                disabled={loading}
                className={`px-4 py-2 rounded font-medium transition-colors ${
                  length === l
                    ? 'bg-blue-600 text-white'
                    : 'bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600'
                }`}
              >
                {l.charAt(0).toUpperCase() + l.slice(1)}
              </button>
            ))}
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Generating...' : 'Generate Summary'}
          </button>

          {summary && (
            <div className="mt-6 prose dark:prose-invert max-w-none">
              <h3 className="text-xl font-semibold mb-2">Summary (Chapters 1-{currentChapter})</h3>
              <div className="whitespace-pre-wrap bg-zinc-50 dark:bg-zinc-800 p-4 rounded">
                {summary}
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="text-zinc-600 dark:text-zinc-400">
          Update your reading progress above to generate a summary.
        </p>
      )}
    </div>
  );
}
```

---

## Phase 4: Subscription & Billing (Days 31-38)

### Subscription Management Page

**File**: `src/app/(dashboard)/settings/subscription/page.tsx`

```typescript
import { auth, currentUser } from '@clerk/nextjs/server';
import { createClient } from '@/lib/clients/supabase';
import { getUserByClerkId } from '@/lib/data/books';

export default async function SubscriptionPage() {
  const { userId } = await auth();
  if (!userId) return null;

  const clerkUser = await currentUser();
  const user = await getUserByClerkId(userId);

  const supabase = createClient();

  // Get current month usage
  const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
  const { data: usage } = await supabase
    .from('usage_periods')
    .select('summary_count')
    .eq('user_id', user.id)
    .eq('period', currentMonth)
    .single();

  const limits = {
    free: { summaries: 3, books: 3 },
    basic: { summaries: 15, books: 'unlimited' },
    premium: { summaries: 'unlimited', books: 'unlimited' }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Subscription</h1>

      <div className="bg-white dark:bg-zinc-900 p-6 rounded-lg shadow mb-8">
        <h2 className="text-xl font-semibold mb-2">Current Plan</h2>
        <p className="text-3xl font-bold capitalize mb-4">{user.subscription_tier}</p>
        <p className="text-zinc-600 dark:text-zinc-400">
          Summaries this month: {usage?.summary_count || 0} / {limits[user.subscription_tier].summaries}
        </p>
      </div>

      {/* Subscription tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SubscriptionTierCard
          name="Free"
          price="$0"
          features={[
            'Up to 3 books',
            '3 summaries per month',
            'Basic progress tracking'
          ]}
          current={user.subscription_tier === 'free'}
        />

        <SubscriptionTierCard
          name="Basic"
          price="$4.99/month"
          features={[
            'Unlimited books',
            '15 summaries per month',
            'Progress tracking',
            'Save past summaries'
          ]}
          current={user.subscription_tier === 'basic'}
          ctaUrl="/upgrade/basic"
        />

        <SubscriptionTierCard
          name="Premium"
          price="$9.99/month"
          features={[
            'Everything in Basic',
            'Unlimited summaries',
            'Character & theme analysis',
            'Export summaries to PDF'
          ]}
          current={user.subscription_tier === 'premium'}
          ctaUrl="/upgrade/premium"
          highlighted
        />
      </div>
    </div>
  );
}
```

### Monthly Reset Cron Job

**File**: `src/app/api/cron/reset-usage/route.ts`

```typescript
import { createClient } from '@/lib/clients/supabase';

export async function GET(req: Request) {
  // Verify Vercel Cron secret
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  // Usage automatically resets because we use period-based table
  // Just need to log for monitoring
  console.log('Monthly usage reset check:', new Date().toISOString());

  const supabase = createClient();

  // Get current period stats for monitoring
  const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
  const { count } = await supabase
    .from('usage_periods')
    .select('*', { count: 'exact', head: true })
    .eq('period', currentMonth);

  console.log(`Active users this month: ${count}`);

  return Response.json({
    success: true,
    period: currentMonth,
    activeUsers: count
  });
}
```

**Vercel Cron Configuration** (`vercel.json`):
```json
{
  "crons": [{
    "path": "/api/cron/reset-usage",
    "schedule": "0 0 1 * *"
  }]
}
```

---

## Phase 5: Polish, Premium Features & Deployment (Days 39-50)

### Premium Feature: PDF Export

**File**: `src/actions/pdf-export.ts`

```typescript
'use server'
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/clients/supabase';
import { getUserByClerkId } from '@/lib/data/books';
import { jsPDF } from 'jspdf';

export async function exportSummaryToPDF(summaryId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');

  const supabase = createClient();
  const user = await getUserByClerkId(userId);

  // Check premium tier
  if (user.subscription_tier !== 'premium') {
    throw new Error('PDF export is a Premium feature');
  }

  // Get summary
  const { data: summary } = await supabase
    .from('user_summaries')
    .select(`
      summary_cache (content),
      user_books (
        current_chapter,
        books (title, authors)
      )
    `)
    .eq('id', summaryId)
    .eq('user_id', user.id)
    .single();

  if (!summary) throw new Error('Summary not found');

  // Generate PDF
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text(summary.user_books.books.title, 10, 10);

  doc.setFontSize(12);
  doc.text(`By ${summary.user_books.books.authors.join(', ')}`, 10, 20);

  doc.setFontSize(10);
  doc.text(`Chapters 1-${summary.user_books.current_chapter}`, 10, 30);

  doc.setFontSize(12);
  const splitText = doc.splitTextToSize(summary.summary_cache.content, 180);
  doc.text(splitText, 10, 40);

  return doc.output('datauristring');
}
```

### Error Boundary

**File**: `src/app/error.tsx`

```typescript
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="container mx-auto px-4 py-16 text-center">
      <h2 className="text-2xl font-bold mb-4">Something went wrong!</h2>
      <p className="text-zinc-600 dark:text-zinc-400 mb-8">{error.message}</p>
      <button
        onClick={reset}
        className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
      >
        Try again
      </button>
    </div>
  );
}
```

### Loading States

**File**: `src/app/(dashboard)/loading.tsx`

```typescript
export default function Loading() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="animate-pulse">
        <div className="h-8 bg-zinc-200 dark:bg-zinc-700 rounded w-1/4 mb-8"></div>
        <div className="grid grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-64 bg-zinc-200 dark:bg-zinc-700 rounded"></div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

---

## Deployment Checklist

### Pre-Development (MCP Verification)

- [ ] Supabase MCP installed and configured with project credentials
- [ ] Vercel MCP installed and configured with account access
- [ ] Test Supabase MCP by querying database or running simple SQL
- [ ] Test Vercel MCP by checking project status or listing deployments
- [ ] Confirm Claude Code can access both MCPs in the conversation

### Pre-Deployment

- [ ] All environment variables set in Vercel
- [ ] Supabase migrations applied to production database
- [ ] RLS policies tested and verified
- [ ] Database indexes created
- [ ] Clerk production instance configured
- [ ] Clerk webhook URL updated to production
- [ ] Clerk Billing plans created (Free, Basic $4.99, Premium $9.99)
- [ ] Upstash Redis provisioned
- [ ] OpenAI API key with billing limits set
- [ ] Google Books API key enabled
- [ ] Vercel Cron jobs configured

### Post-Deployment

- [ ] Test authentication flow (sign up, sign in, sign out)
- [ ] Test webhook delivery (create test user in Clerk)
- [ ] Test subscription upgrade/downgrade
- [ ] Test book addition (free tier limit)
- [ ] Test summary generation (quota enforcement)
- [ ] Test PDF export (Premium feature)
- [ ] Monitor OpenAI API usage
- [ ] Set up error tracking (Sentry/Datadog)
- [ ] Configure domain and SSL
- [ ] Enable Vercel Analytics

### Monitoring

- [ ] OpenAI API cost tracking
- [ ] Supabase database usage
- [ ] Upstash Redis usage
- [ ] Error rates
- [ ] Summary generation success rate
- [ ] User conversion rates (free → paid)

---

## Future Enhancements

### Phase 6 (Future)
- Mobile app (React Native/Expo)
- Import from Goodreads/Kindle
- Social features (share summaries with friends)
- Reading goals and statistics
- Book recommendations based on reading history
- Reading streaks and gamification
- Summary regeneration with feedback
- Text-to-speech for summaries
- Multi-language support
- Book clubs and group reading features

---

## Key Technical Decisions Summary

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| AI Model | GPT-4o-mini | 16x cheaper than GPT-4o, sufficient quality for summaries |
| Queue System | Upstash Redis | Serverless, reliable, integrates well with Vercel |
| Database | Supabase (PostgreSQL) | RLS for security, good for this scale, generous free tier |
| Auth/Billing | Clerk | All-in-one solution, easier than Stripe + custom auth |
| Validation | Zod | Type-safe, integrates with TypeScript, runtime validation |
| Rate Limiting | @upstash/ratelimit | Works in edge runtime, Redis-backed |
| Content Source | User-provided notes | Solves copyright issue, encourages engagement |
| Development Workflow | Supabase + Vercel MCPs | Claude Code can directly manage database and deployments |
| Timeline | 50 days | Realistic for quality implementation with testing |

---

## Notes for Future Updates

- When updating prompts, increment `PROMPT_VERSION` environment variable
- Test all subscription tier transitions thoroughly
- Monitor OpenAI costs closely in first month
- Consider adding batch processing if queue gets long
- May need to optimize summary caching strategy based on usage patterns
- Consider adding summary rating system for quality feedback

---

**Plan Status**: Ready for implementation
**Next Step**: Begin Phase 0 - Foundation & Architecture
