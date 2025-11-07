'use client';

import { useState } from 'react';
import { requestSummary } from '@/actions/summaries';
import { toast } from 'sonner';

interface SummaryGeneratorProps {
  userBookId: string;
  currentChapter: number;
  bookTitle: string;
}

export function SummaryGenerator({
  userBookId,
  currentChapter,
  bookTitle,
}: SummaryGeneratorProps) {
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (currentChapter === 0) {
      toast.error('Please update your reading progress first');
      return;
    }

    setLoading(true);
    setSummary('');
    setJobId(null);

    try {
      const result = await requestSummary(userBookId, length);

      if (result.type === 'immediate') {
        setSummary(result.summary);
        toast.success('Summary retrieved from cache');
        setLoading(false);
      } else {
        setJobId(result.jobId);
        toast.info('Generating summary... This may take a moment.');
        pollJobStatus(result.jobId);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate summary');
      setLoading(false);
    }
  };

  const pollJobStatus = async (jobId: string) => {
    let attempts = 0;
    const maxAttempts = 60; // 2 minutes max

    const interval = setInterval(async () => {
      attempts++;

      if (attempts > maxAttempts) {
        clearInterval(interval);
        setLoading(false);
        toast.error('Summary generation timed out. Please try again.');
        return;
      }

      try {
        const response = await fetch(`/api/summaries/${jobId}`);
        const data = await response.json();

        if (data.status === 'completed') {
          setSummary(data.content);
          setLoading(false);
          clearInterval(interval);
          toast.success('Summary generated!');
        } else if (data.status === 'failed') {
          setLoading(false);
          clearInterval(interval);
          toast.error('Summary generation failed: ' + (data.error || 'Unknown error'));
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 2000); // Poll every 2 seconds
  };

  return (
    <div className="bg-white dark:bg-zinc-900 p-6 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4">Get AI Summary</h2>

      {currentChapter > 0 ? (
        <>
          <p className="text-zinc-600 dark:text-zinc-400 mb-4">
            Generate a summary of chapters 1-{currentChapter} of {bookTitle}
          </p>

          <div className="space-y-4">
            {/* Length Selection */}
            <div>
              <label className="block text-sm font-medium mb-2">Summary Length</label>
              <div className="flex gap-2">
                {(['short', 'medium', 'long'] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => setLength(l)}
                    disabled={loading}
                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                      length === l
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {l.charAt(0).toUpperCase() + l.slice(1)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                {length === 'short' && '~150 words - Quick recap'}
                {length === 'medium' && '~400 words - Balanced overview'}
                {length === 'long' && '~800 words - Detailed summary'}
              </p>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Generating...' : 'Generate Summary'}
            </button>

            {/* Summary Display */}
            {summary && (
              <div className="mt-6 border-t border-zinc-200 dark:border-zinc-700 pt-6">
                <h3 className="text-xl font-semibold mb-3">
                  Summary (Chapters 1-{currentChapter})
                </h3>
                <div className="prose dark:prose-invert max-w-none">
                  <div className="whitespace-pre-wrap bg-zinc-50 dark:bg-zinc-800 p-4 rounded-lg text-sm leading-relaxed">
                    {summary}
                  </div>
                </div>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="text-zinc-600 dark:text-zinc-400">
          Update your reading progress above to generate a summary.
        </p>
      )}
    </div>
  );
}
