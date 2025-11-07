import { API_CONFIG, CACHE_DURATIONS } from '@/lib/constants';
import type { GoogleBooksSearchResponse, GoogleBooksVolume } from '@/lib/types';

const BASE_URL = API_CONFIG.googleBooksBaseUrl;
const API_KEY = API_CONFIG.googleBooksApiKey;

if (!API_KEY) {
  console.warn('GOOGLE_BOOKS_API_KEY is not defined. Book search may be limited.');
}

/**
 * Search for books using Google Books API
 */
export async function searchBooks(query: string): Promise<GoogleBooksSearchResponse> {
  try {
    const url = new URL(BASE_URL);
    url.searchParams.set('q', query);
    url.searchParams.set('maxResults', API_CONFIG.maxSearchResults.toString());
    if (API_KEY) {
      url.searchParams.set('key', API_KEY);
    }

    const response = await fetch(url.toString(), {
      next: { revalidate: CACHE_DURATIONS.bookSearch },
    });

    if (!response.ok) {
      throw new Error(`Google Books API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data as GoogleBooksSearchResponse;
  } catch (error) {
    console.error('Error searching books:', error);
    throw new Error('Failed to search books');
  }
}

/**
 * Get popular/trending books
 * Uses a curated query for fiction books
 */
export async function getPopularBooks(): Promise<GoogleBooksSearchResponse> {
  try {
    const url = new URL(BASE_URL);
    url.searchParams.set('q', 'subject:fiction');
    url.searchParams.set('orderBy', 'relevance');
    url.searchParams.set('maxResults', API_CONFIG.maxSearchResults.toString());
    if (API_KEY) {
      url.searchParams.set('key', API_KEY);
    }

    const response = await fetch(url.toString(), {
      next: { revalidate: CACHE_DURATIONS.popularBooks },
    });

    if (!response.ok) {
      throw new Error(`Google Books API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data as GoogleBooksSearchResponse;
  } catch (error) {
    console.error('Error fetching popular books:', error);
    throw new Error('Failed to fetch popular books');
  }
}

/**
 * Get detailed information about a specific book
 */
export async function getBookDetails(bookId: string): Promise<GoogleBooksVolume> {
  try {
    const url = new URL(`${BASE_URL}/${bookId}`);
    if (API_KEY) {
      url.searchParams.set('key', API_KEY);
    }

    const response = await fetch(url.toString(), {
      next: { revalidate: CACHE_DURATIONS.bookDetails },
    });

    if (!response.ok) {
      throw new Error(`Google Books API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data as GoogleBooksVolume;
  } catch (error) {
    console.error('Error fetching book details:', error);
    throw new Error('Failed to fetch book details');
  }
}

/**
 * Get books by ISBN
 */
export async function getBookByISBN(isbn: string): Promise<GoogleBooksSearchResponse> {
  try {
    const url = new URL(BASE_URL);
    url.searchParams.set('q', `isbn:${isbn}`);
    if (API_KEY) {
      url.searchParams.set('key', API_KEY);
    }

    const response = await fetch(url.toString(), {
      next: { revalidate: CACHE_DURATIONS.bookDetails },
    });

    if (!response.ok) {
      throw new Error(`Google Books API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data as GoogleBooksSearchResponse;
  } catch (error) {
    console.error('Error fetching book by ISBN:', error);
    throw new Error('Failed to fetch book by ISBN');
  }
}
