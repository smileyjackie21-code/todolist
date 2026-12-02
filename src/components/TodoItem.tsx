import { Check, Pencil, Trash2 } from 'lucide-react';
import type { Todo } from '../types/todo.ts';
import { formatDueDate, formatTimestampDate, getDueDateState } from '../utils/date.ts';

interface TodoItemProps {
  todo: Todo;
  isBusy: boolean;
  onToggleComplete: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
}

export function TodoItem({
  todo,
  isBusy,
  onToggleComplete,
  onEdit,
  onDelete,
}: TodoItemProps) {
  const dueState = getDueDateState(todo.due_date, todo.is_completed);

  const dueColorClass =
    dueState === 'overdue'
      ? 'text-red-600 font-medium'
      : dueState === 'due-soon'
        ? 'text-amber-600 font-medium'
        : 'text-slate-500';

  return (
    <li
      className={`group flex items-start justify-between gap-4 border-b border-slate-100 px-4 py-4 last:border-b-0 sm:px-5 transition-colors duration-150 hover:bg-slate-50/75 ${
        isBusy ? 'opacity-60' : ''
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={todo.is_completed}
          aria-label={
            todo.is_completed
              ? `Mark "${todo.title}" as pending`
              : `Mark "${todo.title}" as completed`
          }
          disabled={isBusy}
          onClick={() => onToggleComplete(todo)}
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed"
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-150 ${
              todo.is_completed
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-300 bg-white text-transparent group-hover:border-slate-400'
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
          </span>
        </button>

        <div className="min-w-0 flex-1 pt-1.5">
          <p
            className={`text-[15px] font-medium leading-snug break-words transition-colors ${
              todo.is_completed ? 'text-slate-400 line-through' : 'text-slate-900'
            }`}
          >
            {todo.title}
          </p>

          {todo.description && (
            <p
              className={`mt-1 text-sm leading-relaxed break-words ${
                todo.is_completed ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {todo.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className={todo.is_completed ? 'text-emerald-600 font-medium' : 'text-slate-600'}>
              {todo.is_completed ? 'Completed' : 'Pending'}
            </span>

            {todo.due_date && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className={dueColorClass}>
                  {dueState === 'overdue'
                    ? `Overdue (${formatDueDate(todo.due_date)})`
                    : `Due ${formatDueDate(todo.due_date)}`}
                </span>
              </>
            )}

            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Created {formatTimestampDate(todo.created_at)}</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 pt-0.5">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onEdit(todo)}
          aria-label={`Edit "${todo.title}"`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed sm:w-auto sm:gap-1.5 sm:px-3"
        >
          <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden text-xs font-medium sm:inline">Edit</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => onDelete(todo)}
          aria-label={`Delete "${todo.title}"`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:cursor-not-allowed sm:w-auto sm:gap-1.5 sm:px-3"
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden text-xs font-medium sm:inline">Delete</span>
        </button>
      </div>
    </li>
  );
}
