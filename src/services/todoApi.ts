import type {
  CreateTodoInput,
  Todo,
  TodoCounts,
  TodoFilterStatus,
  TodosResponse,
  UpdateTodoInput,
} from '../types/todo.ts';

interface ApiErrorBody {
  error?: string;
}

async function handleResponse<T>(response: Response): Promise<T> {
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON response fallback handled below
  }

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof (data as ApiErrorBody).error === 'string'
        ? (data as ApiErrorBody).error!
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

export async function fetchTodos(params: {
  status?: TodoFilterStatus;
  search?: string;
  signal?: AbortSignal;
}): Promise<TodosResponse> {
  const query = new URLSearchParams();
  if (params.status && params.status !== 'all') {
    query.set('status', params.status);
  }
  if (params.search && params.search.trim().length > 0) {
    query.set('search', params.search.trim());
  }

  const queryString = query.toString();
  const url = queryString ? `/api/todos?${queryString}` : '/api/todos';
  const response = await fetch(url, { signal: params.signal });
  return handleResponse<TodosResponse>(response);
}

export async function fetchTodoById(id: string): Promise<{ todo: Todo }> {
  const response = await fetch(`/api/todos/${encodeURIComponent(id)}`);
  return handleResponse<{ todo: Todo }>(response);
}

export async function createTodo(
  input: CreateTodoInput
): Promise<{ todo: Todo; counts: TodoCounts }> {
  const response = await fetch('/api/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleResponse<{ todo: Todo; counts: TodoCounts }>(response);
}

export async function updateTodo(
  id: string,
  input: UpdateTodoInput
): Promise<{ todo: Todo; counts: TodoCounts }> {
  const response = await fetch(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleResponse<{ todo: Todo; counts: TodoCounts }>(response);
}

export async function deleteTodo(
  id: string
): Promise<{ deletedId: string; counts: TodoCounts }> {
  const response = await fetch(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return handleResponse<{ deletedId: string; counts: TodoCounts }>(response);
}
