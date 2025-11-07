# Technical Debt & Temporary Workarounds

This document tracks temporary solutions that need proper implementation before production deployment.

---

## 1. User Sync: Auto-Creation Fallback ⚠️ CRITICAL

**Current Implementation:**
- `src/lib/data/users.ts` - Auto-creates users in Supabase when not found
- Uses `currentUser()` from Clerk to fetch email and create user record
- Bypasses proper webhook flow

**Why This Is Temporary:**
- No subscription sync (users stuck on free tier unless manually updated)
- No user update sync (email changes won't propagate)
- Edge cases: race conditions if multiple requests happen simultaneously
- Not production-ready: relies on service client access

**Proper Solution:**
1. Configure Clerk webhook endpoint: `/api/webhooks/clerk`
2. Set up webhook in Clerk dashboard
3. Subscribe to events: `user.created`, `user.updated`, `subscription.created`, `subscription.updated`, `subscription.deleted`
4. Add `CLERK_WEBHOOK_SECRET` to environment variables
5. Remove auto-creation fallback from `getUserByClerkId()`

**When to Fix:** Before production deployment or when implementing subscription billing (Phase 4)

**Files Affected:**
- `src/lib/data/users.ts:12-66` (getUserByClerkId function)
- `src/app/api/webhooks/clerk/route.ts` (already implemented, just needs configuration)

---

## 2. Row Level Security (RLS) Bypass ⚠️ CRITICAL

**Current Implementation:**
- All server actions use `createServiceClient()` to bypass RLS policies
- Security maintained by Clerk `auth()` check + user_id WHERE clauses

**Why This Is Temporary:**
- RLS policies exist but aren't being used properly
- Service client has full database access (security risk if misconfigured)
- Doesn't follow Supabase best practices
- Can't use Supabase's built-in auth features

**Proper Solution:**
1. Configure Supabase to accept Clerk JWTs:
   - Go to Supabase Project Settings → Authentication → JWT Settings
   - Add Clerk's JWT template
   - Configure JWKS URL from Clerk
2. Update `createClient()` to pass Clerk session token
3. Modify RLS policies to work with Clerk's JWT claims
4. Replace all `createServiceClient()` calls with `createClient()`

**When to Fix:** Before production deployment (security requirement)

**Files Affected:**
- `src/actions/books.ts:76-89, 136-148, 189-199, 234-241` (all service client usages)
- `supabase/migrations/001_initial_schema.sql:379-404` (RLS policies)
- Need new migration to update RLS policies for Clerk JWT

---

## 3. Middleware: Missing Service Worker Exclusion (MINOR)

**Current Implementation:**
- Middleware matcher excludes `mockServiceWorker` in pattern

**Why This Is Temporary:**
- Pattern matching workaround instead of proper exclusion
- May cause issues with other service workers or browser extensions

**Proper Solution:**
- Use Clerk's recommended middleware matcher pattern
- Or configure Next.js to properly handle service workers

**When to Fix:** During production optimization or if issues arise

**Files Affected:**
- `src/middleware.ts:49-51`

---

## Implementation Priority

### Before Production (CRITICAL):
1. ✅ Clerk Webhook Setup → Proper user sync
2. ✅ Supabase + Clerk JWT Integration → Remove RLS bypass
3. Test all flows with proper auth

### Nice to Have:
- Middleware pattern cleanup

---

## Testing Checklist (After Fixes)

- [ ] New user signup syncs to Supabase via webhook
- [ ] User email updates sync via webhook
- [ ] Subscription changes sync via webhook
- [ ] RLS policies work with regular client (not service client)
- [ ] All CRUD operations respect RLS
- [ ] No service client usage in production code (except webhooks)
- [ ] Verify webhook idempotency with duplicate deliveries
- [ ] Test edge cases: webhook failures, retries, race conditions

---

## Notes

- All workarounds are clearly commented in the code with "Use service client to bypass RLS"
- The webhook handler is already implemented and tested, just needs deployment configuration
- RLS policies are already written, just need JWT configuration to work properly
