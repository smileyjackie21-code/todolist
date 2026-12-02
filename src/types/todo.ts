export type TodoFilterStatus = 'all' | 'pending' | 'completed';

export interface Todo {
  id: string;
  title: string;
  description: string;
  is_completed: boolean;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TodoCounts {
  total: number;
  pending: number;
  completed: number;
}

export interface TodosResponse {
  todos: Todo[];
  counts: TodoCounts;
}

export interface CreateTodoInput {
  title: string;
  description?: string;
  due_date?: string | null;
}

export interface UpdateTodoInput {
  title?: string;
  description?: string;
  due_date?: string | null;
  is_completed?: boolean;
}
