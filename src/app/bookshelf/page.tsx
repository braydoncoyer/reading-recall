import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { getUserBooks } from '@/lib/data/books';
import { getUserByClerkId } from '@/lib/data/users';
import { BookCard } from '@/components/book-card';
import { StatusFilter } from '@/components/status-filter';
import Link from 'next/link';

interface BookshelfPageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function BookshelfPage({ searchParams }: BookshelfPageProps) {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  const params = await searchParams;
  const user = await getUserByClerkId(userId);
  const status = params.status || 'all';
  const books = await getUserBooks(user.id, status);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <Link
              href="/"
              className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 mb-2 inline-block"
            >
              ← Back to Home
            </Link>
            <h1 className="text-3xl font-bold">My Bookshelf</h1>
            <p className="text-zinc-600 dark:text-zinc-400 mt-1">
              {books.length} {books.length === 1 ? 'book' : 'books'}
            </p>
          </div>
          <StatusFilter currentStatus={status} />
        </div>

        {books.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-xl text-zinc-600 dark:text-zinc-400 mb-4">
              {status === 'all'
                ? 'No books in your library yet.'
                : `No books with status: ${status}`}
            </p>
            <Link
              href="/"
              className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Browse Books
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {books.map((userBook) => (
              <BookCard key={userBook.id} userBook={userBook} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
