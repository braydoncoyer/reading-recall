import { Redis } from '@upstash/redis';
import type { SummaryQueuePayload } from '@/lib/types';

// Only initialize Redis if credentials are available
let redis: Redis | null = null;

if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
}

const QUEUE_NAME = 'summary_queue';

/**
 * Add a summary generation job to the queue
 */
export async function enqueueSummaryJob(payload: SummaryQueuePayload): Promise<void> {
  if (!redis) {
    throw new Error('Redis is not configured. Please add UPSTASH_REDIS credentials.');
  }

  await redis.lpush(QUEUE_NAME, JSON.stringify(payload));
  console.log('Enqueued summary job:', payload.jobId);
}

/**
 * Get the next job from the queue
 * Returns null if queue is empty
 */
export async function dequeueSummaryJob(): Promise<SummaryQueuePayload | null> {
  if (!redis) {
    console.warn('Redis is not configured. Queue operations will fail.');
    return null;
  }

  const job = await redis.rpop(QUEUE_NAME);

  if (!job) {
    return null;
  }

  return JSON.parse(job as string) as SummaryQueuePayload;
}

/**
 * Get the current queue length
 */
export async function getQueueLength(): Promise<number> {
  if (!redis) {
    return 0;
  }

  return (await redis.llen(QUEUE_NAME)) || 0;
}

/**
 * Check if Redis is configured and available
 */
export function isQueueAvailable(): boolean {
  return redis !== null;
}
