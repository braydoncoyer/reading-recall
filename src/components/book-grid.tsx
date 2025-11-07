import { BookSearchCard } from './book-search-card';
import type { GoogleBooksVolume } from '@/lib/types';

interface BookGridProps {
  books: GoogleBooksVolume[];
}

export function BookGrid({ books }: BookGridProps) {
  if (!books || books.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-xl text-zinc-600 dark:text-zinc-400">No books found</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
      {books.map((book) => (
        <BookSearchCard key={book.id} book={book} />
      ))}
    </div>
  );
}
