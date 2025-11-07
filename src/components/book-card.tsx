'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { UserBook, Book } from '@/lib/types';

interface BookCardProps {
  userBook: UserBook & { books: Book };
}

export function BookCard({ userBook }: BookCardProps) {
  const { books, current_chapter, total_chapters, status } = userBook;
  const progress =
    total_chapters && total_chapters > 0 ? (current_chapter / total_chapters) * 100 : 0;

  const statusColors = {
    reading: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    want_to_read: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  };

  const statusLabels = {
    reading: 'Reading',
    completed: 'Completed',
    want_to_read: 'Want to Read',
  };

  return (
    <Link href={`/book/${userBook.id}`}>
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
        <div className="aspect-[2/3] relative bg-zinc-100 dark:bg-zinc-800">
          <Image
            src={books.cover_url || '/placeholder-book.svg'}
            alt={books.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          />
          <div className="absolute top-2 right-2">
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status]}`}
            >
              {statusLabels[status]}
            </span>
          </div>
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-1 line-clamp-2">{books.title}</h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
            {books.authors?.join(', ')}
          </p>

          {total_chapters && total_chapters > 0 ? (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-600 dark:text-zinc-400">Progress</span>
                <span className="font-medium">
                  {current_chapter} / {total_chapters} chapters
                </span>
              </div>
              <div className="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">No progress tracked</p>
          )}
        </div>
      </div>
    </Link>
  );
}
