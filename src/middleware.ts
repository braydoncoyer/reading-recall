import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { NextResponse } from 'next/server';

// Initialize Redis client for rate limiting (only if credentials are available)
let ratelimit: Ratelimit | null = null;

if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '10 s'),
    analytics: true,
  });
}

// Define which routes require authentication
const isProtectedRoute = createRouteMatcher([
  '/bookshelf(.*)',
  '/book(.*)',
  '/settings(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
  // Protect specified routes
  if (isProtectedRoute(req)) {
    await auth.protect();

    // Apply rate limiting to authenticated routes (if configured)
    if (ratelimit) {
      const { userId } = await auth();
      if (userId) {
        const { success } = await ratelimit.limit(userId);

        if (!success) {
          return new NextResponse('Too Many Requests', { status: 429 });
        }
      }
    }
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals, static files, and service workers
    '/((?!_next|mockServiceWorker|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
