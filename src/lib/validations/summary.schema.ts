import { z } from 'zod';

/**
 * Schema for requesting a summary
 */
export const requestSummarySchema = z.object({
  userBookId: z.string().uuid('Invalid book ID'),
  summaryLength: z.enum(['short', 'medium', 'long'], {
    errorMap: () => ({ message: 'Invalid summary length' }),
  }),
});

/**
 * Schema for checking job status
 */
export const jobStatusSchema = z.object({
  jobId: z.string().uuid('Invalid job ID'),
});

export type RequestSummaryInput = z.infer<typeof requestSummarySchema>;
export type JobStatusInput = z.infer<typeof jobStatusSchema>;
