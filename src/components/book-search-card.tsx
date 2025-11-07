'use client';

import Image from 'next/image';
import { useState } from 'react';
import { addBookToLibrary } from '@/actions/books';
import { toast } from 'sonner';
import type { GoogleBooksVolume } from '@/lib/types';

interface BookSearchCardProps {
  book: GoogleBooksVolume;
}

export function BookSearchCard({ book }: BookSearchCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [showChapterInput, setShowChapterInput] = useState(false);
  const [totalChapters, setTotalChapters] = useState('');

  const { volumeInfo } = book;
  const title = volumeInfo.title || 'Unknown Title';
  const authors = volumeInfo.authors?.join(', ') || 'Unknown Author';
  const coverUrl = volumeInfo.imageLinks?.thumbnail || '/placeholder-book.svg';

  const handleAddToLibrary = async () => {
    if (!totalChapters || parseInt(totalChapters) <= 0) {
      toast.error('Please enter the total number of chapters');
      return;
    }

    setIsAdding(true);
    try {
      const result = await addBookToLibrary(book.id, parseInt(totalChapters));

      if (result.success) {
        toast.success('Book added to your library!');
        setShowChapterInput(false);
        setTotalChapters('');
      } else {
        toast.error(result.error || 'Failed to add book');
      }
    } catch (error) {
      toast.error('Failed to add book to library');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <div className="aspect-[2/3] relative bg-zinc-100 dark:bg-zinc-800">
        <Image
          src={coverUrl}
          alt={title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-lg mb-1 line-clamp-2">{title}</h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">{authors}</p>

        {!showChapterInput ? (
          <button
            onClick={() => setShowChapterInput(true)}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition-colors font-medium"
          >
            Add to Library
          </button>
        ) : (
          <div className="space-y-2">
            <input
              type="number"
              min="1"
              placeholder="Total chapters"
              value={totalChapters}
              onChange={(e) => setTotalChapters(e.target.value)}
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-md bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <button
                onClick={handleAddToLibrary}
                disabled={isAdding}
                className="flex-1 bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
              >
                {isAdding ? 'Adding...' : 'Confirm'}
              </button>
              <button
                onClick={() => {
                  setShowChapterInput(false);
                  setTotalChapters('');
                }}
                className="flex-1 bg-zinc-200 dark:bg-zinc-700 py-2 rounded-md hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
