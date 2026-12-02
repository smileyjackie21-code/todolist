import { Router } from 'express';
import type { Request, Response } from 'express';
import type { CreateTodoInput, TodoFilterStatus, UpdateTodoInput } from '../../src/types/todo.ts';
import {
  createTodo,
  deleteTodo,
  getTodoById,
  getTodoCounts,
  listTodos,
  updateTodo,
} from '../db.ts';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 2000;

function isValidDateString(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function parseFilterStatus(raw: unknown): TodoFilterStatus | null {
  if (raw === undefined || raw === '') {
    return 'all';
  }
  if (raw === 'all' || raw === 'pending' || raw === 'completed') {
    return raw;
  }
  return null;
}

export const todosRouter = Router();

todosRouter.get('/', (req: Request, res: Response) => {
  try {
    const status = parseFilterStatus(req.query.status);
    if (!status) {
      res.status(400).json({ error: 'Invalid status filter. Must be all, pending, or completed.' });
      return;
    }

    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const todos = listTodos({ status, search });
    const counts = getTodoCounts();

    res.json({ todos, counts });
  } catch (error) {
    console.error('Error listing todos:', error);
    res.status(500).json({ error: 'Failed to load tasks.' });
  }
});

todosRouter.get('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id ?? '').trim();
    if (!id) {
      res.status(400).json({ error: 'Task ID is required.' });
      return;
    }

    const todo = getTodoById(id);
    if (!todo) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    res.json({ todo });
  } catch (error) {
    console.error('Error fetching todo:', error);
    res.status(500).json({ error: 'Failed to retrieve task.' });
  }
});

todosRouter.post('/', (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Request body must be a JSON object.' });
      return;
    }

    const rawTitle = body.title;
    if (typeof rawTitle !== 'string' || rawTitle.trim().length === 0) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }
    if (rawTitle.trim().length > MAX_TITLE_LENGTH) {
      res.status(400).json({ error: `Task title cannot exceed ${MAX_TITLE_LENGTH} characters.` });
      return;
    }

    let description = '';
    if (body.description !== undefined && body.description !== null) {
      if (typeof body.description !== 'string') {
        res.status(400).json({ error: 'Description must be a string.' });
        return;
      }
      if (body.description.trim().length > MAX_DESCRIPTION_LENGTH) {
        res.status(400).json({
          error: `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`,
        });
        return;
      }
      description = body.description;
    }

    let dueDate: string | null = null;
    if (body.due_date !== undefined && body.due_date !== null && body.due_date !== '') {
      if (typeof body.due_date !== 'string' || !isValidDateString(body.due_date.trim())) {
        res.status(400).json({ error: 'Due date must be a valid YYYY-MM-DD date.' });
        return;
      }
      dueDate = body.due_date.trim();
    }

    const payload: CreateTodoInput = {
      title: rawTitle,
      description,
      due_date: dueDate,
    };

    const todo = createTodo(payload);
    const counts = getTodoCounts();
    res.status(201).json({ todo, counts });
  } catch (error) {
    console.error('Error creating todo:', error);
    res.status(500).json({ error: 'Failed to create task.' });
  }
});

todosRouter.put('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id ?? '').trim();
    if (!id) {
      res.status(400).json({ error: 'Task ID is required.' });
      return;
    }

    const existing = getTodoById(id);
    if (!existing) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Request body must be a JSON object.' });
      return;
    }

    const updates: UpdateTodoInput = {};

    if (body.title !== undefined) {
      if (typeof body.title !== 'string' || body.title.trim().length === 0) {
        res.status(400).json({ error: 'Task title cannot be empty.' });
        return;
      }
      if (body.title.trim().length > MAX_TITLE_LENGTH) {
        res.status(400).json({ error: `Task title cannot exceed ${MAX_TITLE_LENGTH} characters.` });
        return;
      }
      updates.title = body.title;
    }

    if (body.description !== undefined) {
      if (body.description === null) {
        updates.description = '';
      } else if (typeof body.description !== 'string') {
        res.status(400).json({ error: 'Description must be a string.' });
        return;
      } else if (body.description.trim().length > MAX_DESCRIPTION_LENGTH) {
        res.status(400).json({
          error: `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`,
        });
        return;
      } else {
        updates.description = body.description;
      }
    }

    if (body.due_date !== undefined) {
      if (body.due_date === null || body.due_date === '') {
        updates.due_date = null;
      } else if (typeof body.due_date !== 'string' || !isValidDateString(body.due_date.trim())) {
        res.status(400).json({ error: 'Due date must be a valid YYYY-MM-DD date.' });
        return;
      } else {
        updates.due_date = body.due_date.trim();
      }
    }

    if (body.is_completed !== undefined) {
      if (typeof body.is_completed !== 'boolean') {
        res.status(400).json({ error: 'is_completed must be a boolean.' });
        return;
      }
      updates.is_completed = body.is_completed;
    }

    const todo = updateTodo(id, updates);
    if (!todo) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    const counts = getTodoCounts();
    res.json({ todo, counts });
  } catch (error) {
    console.error('Error updating todo:', error);
    res.status(500).json({ error: 'Failed to update task.' });
  }
});

todosRouter.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = String(req.params.id ?? '').trim();
    if (!id) {
      res.status(400).json({ error: 'Task ID is required.' });
      return;
    }

    const deleted = deleteTodo(id);
    if (!deleted) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    const counts = getTodoCounts();
    res.json({ deletedId: id, counts });
  } catch (error) {
    console.error('Error deleting todo:', error);
    res.status(500).json({ error: 'Failed to delete task.' });
  }
});
