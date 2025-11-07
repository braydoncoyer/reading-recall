'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface StatusFilterProps {
  currentStatus: string;
}

const filters = [
  { label: 'All', value: 'all' },
  { label: 'Reading', value: 'reading' },
  { label: 'Completed', value: 'completed' },
  { label: 'Want to Read', value: 'want_to_read' },
];

export function StatusFilter({ currentStatus }: StatusFilterProps) {
  const pathname = usePathname();

  return (
    <div className="flex gap-2">
      {filters.map((filter) => {
        const isActive = currentStatus === filter.value;
        return (
          <Link
            key={filter.value}
            href={`${pathname}?status=${filter.value}`}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              isActive
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700'
            }`}
          >
            {filter.label}
          </Link>
        );
      })}
    </div>
  );
}
