# ReadingRecall Environment Setup Guide

This guide will walk you through setting up all required services and environment variables.

## Setup Checklist

### 1. Clerk (Authentication & Billing) ✅ Required for App to Run

**Sign up:** https://clerk.com

**Steps:**
1. Create a new Clerk application
2. Choose authentication methods (Email, Google, GitHub, etc.)
3. Go to **API Keys** in your Clerk dashboard
4. Copy the following keys to your `.env.local`:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   ```

**Webhook Setup (for user sync):**
1. Go to **Webhooks** in Clerk dashboard
2. Add endpoint: `https://your-app-url.vercel.app/api/webhooks/clerk` (for production)
3. For local development: Use ngrok or Clerk's testing features
4. Subscribe to events: `user.created`, `user.updated`
5. Copy the webhook secret:
   ```
   CLERK_WEBHOOK_SECRET=whsec_...
   ```

**Note:** The app will not work without Clerk credentials.

---

### 2. Supabase (Database) ✅ Required for App to Run

**Sign up:** https://supabase.com

**Steps:**
1. Create a new Supabase project
2. Wait for database to be provisioned (~2 minutes)
3. Go to **Project Settings** → **API**
4. Copy the following to your `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
   ```
5. **Database is already set up!** You already ran the migration manually.

**Note:** The app will not work without Supabase credentials.

---

### 3. Upstash Redis (Queue & Rate Limiting) ⚠️ Required for Phase 3+

**Sign up:** https://upstash.com

**Steps:**
1. Create a new Redis database
2. Choose a region close to your Vercel deployment
3. Go to **Details** tab
4. Copy REST API credentials to your `.env.local`:
   ```
   UPSTASH_REDIS_REST_URL=https://xxxxx.upstash.io
   UPSTASH_REDIS_REST_TOKEN=AXXXxxxx
   ```

**Note:** App will run without this, but rate limiting will be disabled and Phase 3 (AI summaries) won't work.

---

### 4. OpenAI (AI Summaries) ⚠️ Required for Phase 3+

**Sign up:** https://platform.openai.com

**Steps:**
1. Go to **API Keys** section
2. Create a new secret key
3. **IMPORTANT:** Set up billing limits to avoid surprise charges
   - Go to **Billing** → **Usage Limits**
   - Set a monthly budget (e.g., $10-20 to start)
4. Copy to your `.env.local`:
   ```
   OPENAI_API_KEY=sk-proj-...
   ```

**Cost Estimate:** Using GPT-4o-mini (~$0.0015 per summary)
- Basic tier (15 summaries/month): ~$0.02/user
- Premium tier (unlimited): Reasonable with normal usage

**Note:** App will run without this, but AI summary generation won't work.

---

### 5. Google Books API (Book Search) ⚠️ Optional but Recommended

**Sign up:** https://console.cloud.google.com

**Steps:**
1. Create a new Google Cloud project (or use existing)
2. Enable the **Books API**
   - Go to **APIs & Services** → **Library**
   - Search for "Books API"
   - Click **Enable**
3. Create credentials:
   - Go to **APIs & Services** → **Credentials**
   - Click **Create Credentials** → **API Key**
4. Copy to your `.env.local`:
   ```
   GOOGLE_BOOKS_API_KEY=AIzaSy...
   ```

**Note:** App will work without this but with rate limits. The API key removes rate limits and improves reliability.

---

### 6. Vercel Cron (Optional for Production)

**Sign up:** https://vercel.com

**Steps:**
1. Deploy your app to Vercel (we can do this later)
2. The cron job is already configured in the code
3. Generate a random secret for security:
   ```bash
   openssl rand -base64 32
   ```
4. Add to Vercel environment variables:
   ```
   CRON_SECRET=your-generated-secret
   ```

**Purpose:** Resets monthly usage counters on the 1st of each month.

**Note:** Only needed in production, not for local development.

---

## Creating Your .env.local File

1. Copy the `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in the values from the services above.

3. **Minimum Required for Development:**
   ```env
   # Required to run the app
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...

   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

   # App Configuration (can use defaults)
   PROMPT_VERSION=1
   MAX_BOOKS_FREE=3
   MAX_SUMMARIES_FREE=3
   MAX_SUMMARIES_BASIC=15
   ```

4. **Add Later (for Phase 3):**
   ```env
   # For AI summaries
   OPENAI_API_KEY=sk-proj-...

   # For queue system
   UPSTASH_REDIS_REST_URL=https://xxxxx.upstash.io
   UPSTASH_REDIS_REST_TOKEN=AXXXxxxx

   # Optional
   GOOGLE_BOOKS_API_KEY=AIzaSy...
   CLERK_WEBHOOK_SECRET=whsec_...
   ```

---

## Testing Your Setup

After adding credentials, restart your dev server:

```bash
# Stop the server (Ctrl+C)
npm run dev
```

**Test Checklist:**
- [ ] Homepage loads without errors
- [ ] Search bar works
- [ ] Popular books display
- [ ] You can sign in/sign up with Clerk
- [ ] After signing in, you can access /bookshelf
- [ ] You can add a book to your library

---

## Summary: What You Need Right Now

**To get the app running (Phase 0-2):**
1. ✅ Clerk account + API keys
2. ✅ Supabase account + API keys (database already migrated)

**Can wait until Phase 3:**
3. ⏳ Upstash Redis (for queues and rate limiting)
4. ⏳ OpenAI API key (for AI summaries)
5. ⏳ Google Books API key (optional, improves search)
6. ⏳ Clerk webhook secret (for production user sync)

---

## Next Steps

Once you have Clerk and Supabase credentials:
1. Create `.env.local` file
2. Add Clerk and Supabase environment variables
3. Restart dev server
4. Test authentication and basic features
5. Continue with Phase 3 implementation
