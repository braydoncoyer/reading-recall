'use server';
import { createClient } from '@/lib/clients/supabase';
import { cache } from 'react';
import type { UserBook, Book } from '@/lib/types';

/**
 * Get all books in a user's library
 * React cache for deduplication within request
 */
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
      user_notes,
      books (
        id,
        title,
        authors,
        cover_url,
        description,
        publisher,
        published_date,
        page_count
      )
    `)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching user books:', error);
    throw error;
  }

  return data as (UserBook & { books: Book })[];
});

/**
 * Get a specific book with user's progress
 */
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

  if (error) {
    console.error('Error fetching book with progress:', error);
    throw error;
  }

  return data as UserBook & { books: Book };
});

/**
 * Get book details by Google Books ID
 */
export const getBookById = cache(async (bookId: string) => {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('id', bookId)
    .single();

  if (error) {
    console.error('Error fetching book:', error);
    throw error;
  }

  return data as Book;
});

/**
 * Get total count of books in user's library
 */
export const getUserBookCount = cache(async (userId: string) => {
  const supabase = createClient();

  const { count, error } = await supabase
    .from('user_books')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (error) {
    console.error('Error counting user books:', error);
    throw error;
  }

  return count || 0;
});
