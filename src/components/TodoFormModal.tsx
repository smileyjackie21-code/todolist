import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Todo } from '../types/todo.ts';

export interface TodoFormSubmitData {
  title: string;
  description: string;
  due_date: string | null;
  is_completed?: boolean;
}

interface TodoFormModalProps {
  isOpen: boolean;
  editingTodo: Todo | null;
  isSubmitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (data: TodoFormSubmitData) => Promise<void>;
}

export function TodoFormModal({
  isOpen,
  editingTodo,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}: TodoFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (editingTodo) {
      setTitle(editingTodo.title);
      setDescription(editingTodo.description);
      setDueDate(editingTodo.due_date ?? '');
      setIsCompleted(editingTodo.is_completed);
    } else {
      setTitle('');
      setDescription('');
      setDueDate('');
      setIsCompleted(false);
    }
    setValidationError(null);

    const frame = requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [isOpen, editingTodo]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError('Please enter a task title.');
      titleInputRef.current?.focus();
      return;
    }
    if (trimmedTitle.length > 200) {
      setValidationError('Task title cannot exceed 200 characters.');
      return;
    }
    if (description.trim().length > 2000) {
      setValidationError('Description cannot exceed 2000 characters.');
      return;
    }

    setValidationError(null);

    await onSubmit({
      title: trimmedTitle,
      description: description.trim(),
      due_date: dueDate.trim() ? dueDate.trim() : null,
      ...(editingTodo ? { is_completed: isCompleted } : {}),
    });
  };

  const errorMessage = validationError ?? serverError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="todo-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="todo-modal-title" className="text-base font-semibold text-slate-900">
            {editingTodo ? 'Edit Todo' : 'Create New Todo'}
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label htmlFor="todo-title" className="block text-sm font-medium text-slate-700">
              Title <span className="text-red-600">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="todo-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="e.g., Prepare weekly sprint review"
              maxLength={200}
              required
              disabled={isSubmitting}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="todo-description" className="block text-sm font-medium text-slate-700">
              Description <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="todo-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add any context, notes, or checklist details..."
              maxLength={2000}
              disabled={isSubmitting}
              className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="todo-due-date" className="block text-sm font-medium text-slate-700">
                Due date <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="todo-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={isSubmitting}
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:bg-slate-50"
              />
            </div>

            {editingTodo && (
              <div>
                <span className="block text-sm font-medium text-slate-700">Status</span>
                <div className="mt-1.5 flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3.5">
                  <label className="flex w-full cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={isCompleted}
                      onChange={(e) => setIsCompleted(e.target.checked)}
                      disabled={isSubmitting}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <span>{isCompleted ? 'Completed' : 'Pending'}</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[40px] items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? editingTodo
                  ? 'Saving...'
                  : 'Creating...'
                : editingTodo
                  ? 'Save Changes'
                  : 'Create Todo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
