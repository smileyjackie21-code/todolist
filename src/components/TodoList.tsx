import { AlertCircle, CheckSquare, Plus } from 'lucide-react';
import type { Todo, TodoFilterStatus } from '../types/todo.ts';
import { TodoItem } from './TodoItem.tsx';

interface TodoListProps {
  todos: Todo[];
  totalCount: number;
  statusFilter: TodoFilterStatus;
  searchQuery: string;
  isLoading: boolean;
  error: string | null;
  busyIds: Set<string>;
  onRetry: () => void;
  onAddClick: () => void;
  onResetFilters: () => void;
  onToggleComplete: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
}

export function TodoList({
  todos,
  totalCount,
  statusFilter,
  searchQuery,
  isLoading,
  error,
  busyIds,
  onRetry,
  onAddClick,
  onResetFilters,
  onToggleComplete,
  onEdit,
  onDelete,
}: TodoListProps) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-white px-6 py-12 text-center"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900">Unable to load tasks</h2>
        <p className="mt-1 max-w-md text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          Try again
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading tasks"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="flex items-start gap-4 border-b border-slate-100 px-5 py-4 last:border-b-0"
          >
            <div className="mt-1 h-5 w-5 shrink-0 animate-pulse rounded-md bg-slate-200" />
            <div className="flex-1 space-y-2.5">
              <div className="h-4 w-2/5 animate-pulse rounded bg-slate-200" />
              <div className="h-3.5 w-3/5 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (todos.length === 0) {
    const hasActiveFilters = statusFilter !== 'all' || searchQuery.trim().length > 0;

    if (totalCount === 0 && !hasActiveFilters) {
      return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
            <CheckSquare className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">No tasks yet</h2>
          <p className="mt-1.5 max-w-sm text-sm text-slate-500">
            Create your first task to start organizing your day with due dates and completion tracking.
          </p>
          <button
            type="button"
            onClick={onAddClick}
            className="mt-6 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add First Todo</span>
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
        <h2 className="text-base font-semibold text-slate-900">No matching tasks</h2>
        <p className="mt-1.5 max-w-sm text-sm text-slate-500">
          {searchQuery.trim()
            ? `No tasks matched "${searchQuery.trim()}"${statusFilter !== 'all' ? ` in ${statusFilter}` : ''}.`
            : `There are currently no ${statusFilter} tasks.`}
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          Reset filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <ul aria-label="Todo tasks">
        {todos.map((todo) => (
          <TodoItem
            key={todo.id}
            todo={todo}
            isBusy={busyIds.has(todo.id)}
            onToggleComplete={onToggleComplete}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </div>
  );
}
