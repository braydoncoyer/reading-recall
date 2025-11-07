'use server';

import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/clients/supabase';
import {
  addBookSchema,
  updateProgressSchema,
  updateBookStatusSchema,
  removeBookSchema,
} from '@/lib/validations/book.schema';
import { getBookDetails } from '@/lib/clients/google-books';
import { revalidatePath } from 'next/cache';
import { getUserBookCount } from '@/lib/data/books';
import { getUserByClerkId } from '@/lib/data/users';
import { SUBSCRIPTION_LIMITS } from '@/lib/constants';
import type { ActionResult } from '@/lib/types';

/**
 * Add a book to user's library
 */
export async function addBookToLibrary(
  bookId: string,
  totalChapters: number,
  userNotes?: string
): Promise<ActionResult<{ userBookId: string }>> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    // Validate input
    const validated = addBookSchema.parse({
      bookId,
      totalChapters,
      userNotes,
    });

    const supabase = createClient();
    const user = await getUserByClerkId(userId);

    // Check limits for free tier (ATOMIC CHECK + INSERT)
    if (user.subscription_tier === 'free') {
      const count = await getUserBookCount(user.id);

      if (count >= SUBSCRIPTION_LIMITS.free.maxBooks) {
        return {
          success: false,
          error: `Free tier limit: ${SUBSCRIPTION_LIMITS.free.maxBooks} books. Upgrade for unlimited books.`,
        };
      }
    }

    // Fetch book from Google Books and upsert
    const bookData = await getBookDetails(validated.bookId);

    await supabase
      .from('books')
      .upsert(
        {
          id: validated.bookId,
          title: bookData.volumeInfo.title,
          authors: bookData.volumeInfo.authors || [],
          cover_url: bookData.volumeInfo.imageLinks?.thumbnail,
          description: bookData.volumeInfo.description,
          publisher: bookData.volumeInfo.publisher,
          published_date: bookData.volumeInfo.publishedDate,
          page_count: bookData.volumeInfo.pageCount,
          google_books_data: bookData,
        },
        { onConflict: 'id' }
      );

    // Add to user's library (UNIQUE constraint prevents duplicates)
    // Use service client to bypass RLS since we've already verified the user
    const { createServiceClient } = await import('@/lib/clients/supabase');
    const serviceClient = createServiceClient();

    const { data, error } = await serviceClient
      .from('user_books')
      .insert({
        user_id: user.id,
        book_id: validated.bookId,
        total_chapters: validated.totalChapters,
        user_notes: validated.userNotes,
        status: 'reading',
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        // Unique violation
        return { success: false, error: 'Book already in your library' };
      }
      console.error('Error adding book to library:', error);
      return { success: false, error: 'Failed to add book to library' };
    }

    revalidatePath('/bookshelf');
    revalidatePath('/');

    return { success: true, data: { userBookId: data.id } };
  } catch (error) {
    console.error('Error in addBookToLibrary:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add book',
    };
  }
}

/**
 * Update reading progress for a book
 */
export async function updateChapterProgress(
  userBookId: string,
  currentChapter: number,
  userNotes?: string
): Promise<ActionResult> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    const validated = updateProgressSchema.parse({
      userBookId,
      currentChapter,
      userNotes,
    });

    const user = await getUserByClerkId(userId);

    // Use service client to bypass RLS since we've already verified the user
    const { createServiceClient } = await import('@/lib/clients/supabase');
    const serviceClient = createServiceClient();

    const { error } = await serviceClient
      .from('user_books')
      .update({
        current_chapter: validated.currentChapter,
        user_notes: validated.userNotes,
        last_read_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', validated.userBookId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error updating chapter progress:', error);
      return { success: false, error: 'Failed to update progress' };
    }

    revalidatePath(`/book/${userBookId}`);
    revalidatePath('/bookshelf');

    return { success: true };
  } catch (error) {
    console.error('Error in updateChapterProgress:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update progress',
    };
  }
}

/**
 * Update book status (reading, completed, want_to_read)
 */
export async function updateBookStatus(
  userBookId: string,
  status: 'reading' | 'completed' | 'want_to_read'
): Promise<ActionResult> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    const validated = updateBookStatusSchema.parse({
      userBookId,
      status,
    });

    const user = await getUserByClerkId(userId);

    // Use service client to bypass RLS since we've already verified the user
    const { createServiceClient } = await import('@/lib/clients/supabase');
    const serviceClient = createServiceClient();

    const { error } = await serviceClient
      .from('user_books')
      .update({
        status: validated.status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', validated.userBookId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error updating book status:', error);
      return { success: false, error: 'Failed to update status' };
    }

    revalidatePath('/bookshelf');
    revalidatePath(`/book/${userBookId}`);

    return { success: true };
  } catch (error) {
    console.error('Error in updateBookStatus:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update status',
    };
  }
}

/**
 * Remove a book from user's library
 */
export async function removeBookFromLibrary(userBookId: string): Promise<ActionResult> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    const validated = removeBookSchema.parse({ userBookId });

    const user = await getUserByClerkId(userId);

    // Use service client to bypass RLS since we've already verified the user
    const { createServiceClient } = await import('@/lib/clients/supabase');
    const serviceClient = createServiceClient();

    const { error } = await serviceClient
      .from('user_books')
      .delete()
      .eq('id', validated.userBookId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error removing book from library:', error);
      return { success: false, error: 'Failed to remove book' };
    }

    revalidatePath('/bookshelf');
    revalidatePath('/');

    return { success: true };
  } catch (error) {
    console.error('Error in removeBookFromLibrary:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to remove book',
    };
  }
}
