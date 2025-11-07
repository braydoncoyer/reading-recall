import { searchBooks } from '@/lib/clients/google-books';
import { BookGrid } from '@/components/book-grid';
import { SearchBar } from '@/components/search-bar';
import Link from 'next/link';

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q;

  if (!query) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto mb-12">
            <h1 className="text-3xl font-bold mb-4 text-center">Search Books</h1>
            <SearchBar />
          </div>
          <div className="text-center py-16">
            <p className="text-xl text-zinc-600 dark:text-zinc-400">
              Enter a search query to find books
            </p>
          </div>
        </div>
      </div>
    );
  }

  const results = await searchBooks(query);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto mb-8">
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 mb-4 inline-block"
          >
            ← Back to Home
          </Link>
          <SearchBar />
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Search Results</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            {results.totalItems > 0 ? (
              <>
                Found {results.totalItems.toLocaleString()} results for &quot;{query}&quot;
              </>
            ) : (
              <>No results found for &quot;{query}&quot;</>
            )}
          </p>
        </div>

        <BookGrid books={results.items || []} />
      </div>
    </div>
  );
}
