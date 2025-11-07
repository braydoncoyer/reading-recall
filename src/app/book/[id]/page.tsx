import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { getBookWithProgress } from '@/lib/data/books';
import { getUserByClerkId } from '@/lib/data/users';
import { SummaryGenerator } from '@/components/summary-generator';
import { ChapterTracker } from '@/components/chapter-tracker';
import Image from 'next/image';
import Link from 'next/link';

interface BookDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  const { id } = await params;
  const user = await getUserByClerkId(userId);
  const userBook = await getBookWithProgress(id, user.id);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="container mx-auto px-4 py-8">
        <Link
          href="/bookshelf"
          className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 mb-4 inline-block"
        >
          ← Back to Bookshelf
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
          {/* Book Info */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-lg p-6">
              <div className="aspect-[2/3] relative bg-zinc-100 dark:bg-zinc-800 rounded-lg overflow-hidden mb-4">
                <Image
                  src={userBook.books.cover_url || '/placeholder-book.svg'}
                  alt={userBook.books.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <h1 className="text-2xl font-bold mb-2">{userBook.books.title}</h1>
              <p className="text-zinc-600 dark:text-zinc-400 mb-4">
                {userBook.books.authors?.join(', ')}
              </p>
              {userBook.books.description && (
                <p className="text-sm text-zinc-700 dark:text-zinc-300 line-clamp-6">
                  {userBook.books.description}
                </p>
              )}
            </div>
          </div>

          {/* Progress & Summary */}
          <div className="lg:col-span-2 space-y-6">
            <ChapterTracker
              userBookId={userBook.id}
              currentChapter={userBook.current_chapter}
              totalChapters={userBook.total_chapters}
              userNotes={userBook.user_notes}
            />

            <SummaryGenerator
              userBookId={userBook.id}
              currentChapter={userBook.current_chapter}
              bookTitle={userBook.books.title}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
