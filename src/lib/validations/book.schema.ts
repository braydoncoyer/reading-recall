import { z } from 'zod';

/**
 * Schema for adding a book to user's library
 */
export const addBookSchema = z.object({
  bookId: z
    .string()
    .min(1, 'Book ID is required')
    .max(100, 'Book ID is too long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid book ID format'),
  totalChapters: z
    .number()
    .int('Total chapters must be a whole number')
    .positive('Total chapters must be positive')
    .max(1000, 'Total chapters cannot exceed 1000'),
  userNotes: z.string().max(10000, 'Notes cannot exceed 10,000 characters').optional(),
});

/**
 * Schema for updating reading progress
 */
export const updateProgressSchema = z.object({
  userBookId: z.string().uuid('Invalid book ID'),
  currentChapter: z
    .number()
    .int('Current chapter must be a whole number')
    .nonnegative('Current chapter cannot be negative'),
  userNotes: z.string().max(10000, 'Notes cannot exceed 10,000 characters').optional(),
});

/**
 * Schema for updating book status
 */
export const updateBookStatusSchema = z.object({
  userBookId: z.string().uuid('Invalid book ID'),
  status: z.enum(['reading', 'completed', 'want_to_read'], {
    errorMap: () => ({ message: 'Invalid status' }),
  }),
});

/**
 * Schema for search query
 */
export const searchQuerySchema = z.object({
  query: z
    .string()
    .min(1, 'Search query is required')
    .max(200, 'Search query is too long')
    .trim(),
});

/**
 * Schema for removing a book from library
 */
export const removeBookSchema = z.object({
  userBookId: z.string().uuid('Invalid book ID'),
});

export type AddBookInput = z.infer<typeof addBookSchema>;
export type UpdateProgressInput = z.infer<typeof updateProgressSchema>;
export type UpdateBookStatusInput = z.infer<typeof updateBookStatusSchema>;
export type SearchQueryInput = z.infer<typeof searchQuerySchema>;
export type RemoveBookInput = z.infer<typeof removeBookSchema>;
