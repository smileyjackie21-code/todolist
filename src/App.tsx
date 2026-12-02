/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal.tsx';
import { Header } from './components/Header.tsx';
import { StatsBar } from './components/StatsBar.tsx';
import { Toast } from './components/Toast.tsx';
import type { ToastMessage } from './components/Toast.tsx';
import { TodoFormModal } from './components/TodoFormModal.tsx';
import type { TodoFormSubmitData } from './components/TodoFormModal.tsx';
import { TodoList } from './components/TodoList.tsx';
import { Toolbar } from './components/Toolbar.tsx';
import { createTodo, deleteTodo, fetchTodos, updateTodo } from './services/todoApi.ts';
import type { Todo, TodoCounts, TodoFilterStatus } from './types/todo.ts';

const EMPTY_COUNTS: TodoCounts = { total: 0, pending: 0, completed: 0 };

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [counts, setCounts] = useState<TodoCounts>(EMPTY_COUNTS);
  const [statusFilter, setStatusFilter] = useState<TodoFilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingTodo, setDeletingTodo] = useState<Todo | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    setLoadError(null);

    fetchTodos({
      status: statusFilter,
      search: debouncedSearch,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) return;
        setTodos(data.todos);
        setCounts(data.counts);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message = err instanceof Error ? err.message : 'Unable to fetch tasks.';
        setLoadError(message);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [statusFilter, debouncedSearch, reloadNonce]);

  const triggerReload = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setEditingTodo(null);
    setFormError(null);
    setIsFormOpen(true);
  }, []);

  const handleOpenEdit = useCallback((todo: Todo) => {
    setEditingTodo(todo);
    setFormError(null);
    setIsFormOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    if (isSubmitting) return;
    setIsFormOpen(false);
    setEditingTodo(null);
    setFormError(null);
  }, [isSubmitting]);

  const handleFormSubmit = useCallback(
    async (data: TodoFormSubmitData) => {
      setIsSubmitting(true);
      setFormError(null);
      try {
        if (editingTodo) {
          const result = await updateTodo(editingTodo.id, {
            title: data.title,
            description: data.description,
            due_date: data.due_date,
            is_completed: data.is_completed,
          });
          setCounts(result.counts);
          setIsFormOpen(false);
          setEditingTodo(null);
          showToast('success', 'Task updated.');
          triggerReload();
        } else {
          const result = await createTodo({
            title: data.title,
            description: data.description,
            due_date: data.due_date,
          });
          setCounts(result.counts);
          setIsFormOpen(false);
          showToast('success', 'Task created.');
          triggerReload();
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to save task.';
        setFormError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [editingTodo, showToast, triggerReload]
  );

  const handleToggleComplete = useCallback(
    async (todo: Todo) => {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.add(todo.id);
        return next;
      });

      try {
        const nextCompleted = !todo.is_completed;
        const result = await updateTodo(todo.id, { is_completed: nextCompleted });
        setCounts(result.counts);
        showToast(
          'success',
          nextCompleted ? 'Task marked as completed.' : 'Task marked as pending.'
        );
        triggerReload();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to update task status.';
        showToast('error', message);
      } finally {
        setBusyIds((prev) => {
          const next = new Set(prev);
          next.delete(todo.id);
          return next;
        });
      }
    },
    [showToast, triggerReload]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingTodo) return;

    setIsDeleting(true);
    try {
      const result = await deleteTodo(deletingTodo.id);
      setCounts(result.counts);
      setTodos((prev) => prev.filter((item) => item.id !== deletingTodo.id));
      setDeletingTodo(null);
      showToast('success', 'Task deleted.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete task.';
      showToast('error', message);
    } finally {
      setIsDeleting(false);
    }
  }, [deletingTodo, showToast]);

  const handleResetFilters = useCallback(() => {
    setStatusFilter('all');
    setSearchQuery('');
    setDebouncedSearch('');
  }, []);

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        activeStatus={statusFilter}
        onSelectStatus={setStatusFilter}
        onAddClick={handleOpenCreate}
      />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Daily Tasks
          </h1>
          <p className="text-sm text-slate-500">
            Organize, track, and complete your daily work in one focused workspace.
          </p>
        </div>

        <div className="space-y-6">
          <StatsBar counts={counts} isLoading={isLoading && counts.total === 0} />

          <section aria-label="Task management" className="space-y-4">
            <Toolbar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              statusFilter={statusFilter}
              onStatusChange={setStatusFilter}
              counts={counts}
            />

            <TodoList
              todos={todos}
              totalCount={counts.total}
              statusFilter={statusFilter}
              searchQuery={debouncedSearch}
              isLoading={isLoading}
              error={loadError}
              busyIds={busyIds}
              onRetry={triggerReload}
              onAddClick={handleOpenCreate}
              onResetFilters={handleResetFilters}
              onToggleComplete={handleToggleComplete}
              onEdit={handleOpenEdit}
              onDelete={setDeletingTodo}
            />
          </section>
        </div>
      </main>

      <TodoFormModal
        isOpen={isFormOpen}
        editingTodo={editingTodo}
        isSubmitting={isSubmitting}
        serverError={formError}
        onClose={handleCloseForm}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDeleteModal
        todo={deletingTodo}
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeletingTodo(null);
        }}
        onConfirm={handleConfirmDelete}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
