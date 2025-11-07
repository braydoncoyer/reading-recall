'use client';

import { useState } from 'react';
import { updateChapterProgress } from '@/actions/books';
import { toast } from 'sonner';

interface ChapterTrackerProps {
  userBookId: string;
  currentChapter: number;
  totalChapters: number | null;
  userNotes: string | null;
}

export function ChapterTracker({
  userBookId,
  currentChapter: initialChapter,
  totalChapters,
  userNotes: initialNotes,
}: ChapterTrackerProps) {
  const [currentChapter, setCurrentChapter] = useState(initialChapter);
  const [userNotes, setUserNotes] = useState(initialNotes || '');
  const [isSaving, setIsSaving] = useState(false);

  const progress =
    totalChapters && totalChapters > 0 ? (currentChapter / totalChapters) * 100 : 0;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await updateChapterProgress(userBookId, currentChapter, userNotes);

      if (result.success) {
        toast.success('Progress updated!');
      } else {
        toast.error(result.error || 'Failed to update progress');
      }
    } catch (error) {
      toast.error('Failed to update progress');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 p-6 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4">Reading Progress</h2>

      <div className="space-y-4">
        {/* Progress Bar */}
        {totalChapters && totalChapters > 0 && (
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-zinc-600 dark:text-zinc-400">Progress</span>
              <span className="font-medium">
                {currentChapter} / {totalChapters} chapters ({Math.round(progress)}%)
              </span>
            </div>
            <div className="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Current Chapter Input */}
        <div>
          <label htmlFor="currentChapter" className="block text-sm font-medium mb-2">
            Current Chapter
          </label>
          <input
            id="currentChapter"
            type="number"
            min="0"
            max={totalChapters || undefined}
            value={currentChapter}
            onChange={(e) => setCurrentChapter(parseInt(e.target.value) || 0)}
            className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-md bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {totalChapters
              ? `Enter a number between 0 and ${totalChapters}`
              : 'Enter your current chapter number'}
          </p>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="userNotes" className="block text-sm font-medium mb-2">
            Chapter Notes & Highlights
          </label>
          <textarea
            id="userNotes"
            rows={6}
            value={userNotes}
            onChange={(e) => setUserNotes(e.target.value)}
            placeholder="Add notes, key quotes, or highlights from your reading... These will help generate better AI summaries!"
            className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-md bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            maxLength={10000}
          />
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {userNotes.length} / 10,000 characters
          </p>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSaving ? 'Saving...' : 'Save Progress'}
        </button>
      </div>
    </div>
  );
}
