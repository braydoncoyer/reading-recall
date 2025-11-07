import { Suspense } from 'react';
import { getPopularBooks } from '@/lib/clients/google-books';
import { BookGrid } from '@/components/book-grid';
import { SearchBar } from '@/components/search-bar';

export const revalidate = 3600; // Revalidate every hour

export default async function HomePage() {
  const popularBooksData = await getPopularBooks();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto mb-12">
          <h1 className="text-4xl font-bold mb-4 text-center">Welcome to ReadingRecall</h1>
          <p className="text-center text-zinc-600 dark:text-zinc-400 mb-8">
            Track your reading progress and get AI-powered summaries to help you remember where
            you left off
          </p>
          <SearchBar />
        </div>

        <div>
          <h2 className="text-2xl font-semibold mb-6">Popular Books</h2>
          <Suspense fallback={<BookGridSkeleton />}>
            <BookGrid books={popularBooksData.items || []} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

function BookGridSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
      {[...Array(10)].map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[2/3] bg-zinc-200 dark:bg-zinc-800 rounded-lg mb-4" />
          <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded mb-2" />
          <div className="h-3 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
        </div>
      ))}
    </div>
  );
}
