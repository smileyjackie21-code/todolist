import type { TodoCounts } from '../types/todo.ts';

interface StatsBarProps {
  counts: TodoCounts;
  isLoading: boolean;
}

export function StatsBar({ counts, isLoading }: StatsBarProps) {
  const completionRate =
    counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  const cards = [
    {
      label: 'Total Tasks',
      value: counts.total,
      detail: counts.total === 1 ? '1 task in workspace' : `${counts.total} tasks in workspace`,
      accentClass: 'text-slate-900',
    },
    {
      label: 'Pending',
      value: counts.pending,
      detail: counts.pending === 0 ? 'All caught up' : 'Awaiting completion',
      accentClass: 'text-amber-600',
    },
    {
      label: 'Completed',
      value: counts.completed,
      detail: `${completionRate}% completion rate`,
      accentClass: 'text-emerald-600',
    },
  ];

  return (
    <section aria-label="Task summary statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150"
        >
          <p className="text-xs font-medium text-slate-500">{card.label}</p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            {isLoading ? (
              <div
                aria-hidden="true"
                className="h-9 w-16 animate-pulse rounded-md bg-slate-100"
              />
            ) : (
              <p
                className={`font-mono text-3xl font-semibold tracking-tight tabular-nums ${card.accentClass}`}
              >
                {card.value}
              </p>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">{card.detail}</p>
        </div>
      ))}
    </section>
  );
}
