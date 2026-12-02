import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  CreateTodoInput,
  Todo,
  TodoCounts,
  TodoFilterStatus,
  UpdateTodoInput,
} from '../src/types/todo.ts';

interface TodoRow {
  id: string;
  title: string;
  description: string;
  is_completed: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'todos.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    is_completed INTEGER NOT NULL DEFAULT 0,
    due_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_todos_completed_created
    ON todos (is_completed, created_at DESC);
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

function formatOffsetDate(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function seedSampleTodosIfNeeded(): void {
  const seededFlag = db
    .prepare("SELECT value FROM app_meta WHERE key = 'seeded_initial_samples'")
    .get() as unknown as { value: string } | undefined;

  if (seededFlag) {
    return;
  }

  const countRow = db
    .prepare('SELECT COUNT(*) AS count FROM todos')
    .get() as unknown as { count: number };

  if (Number(countRow?.count ?? 0) === 0) {
    const now = Date.now();
    const samples = [
      {
        title: 'Finalize Q4 product roadmap presentation',
        description: 'Align engineering milestones with customer feedback ahead of Friday review.',
        is_completed: 0,
        due_date: formatOffsetDate(1),
        created_at: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
      },
      {
        title: 'Review pull requests for API validation',
        description: 'Check edge cases on date formatting and query parameter error handling.',
        is_completed: 0,
        due_date: formatOffsetDate(0),
        created_at: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
      },
      {
        title: 'Schedule dentist appointment',
        description: 'Call clinic before noon to confirm next Tuesday morning slot.',
        is_completed: 0,
        due_date: formatOffsetDate(4),
        created_at: new Date(now - 1000 * 60 * 60 * 14).toISOString(),
      },
      {
        title: 'Declutter desktop and archive old project files',
        description: '',
        is_completed: 0,
        due_date: null,
        created_at: new Date(now - 1000 * 60 * 60 * 26).toISOString(),
      },
      {
        title: 'Send weekly status update to stakeholders',
        description: 'Summarized sprint progress, blockers resolved, and upcoming deliverables.',
        is_completed: 1,
        due_date: formatOffsetDate(-1),
        created_at: new Date(now - 1000 * 60 * 60 * 36).toISOString(),
      },
      {
        title: 'Renew domain registration and SSL certificate',
        description: 'Verified auto-renewal settings in registrar dashboard.',
        is_completed: 1,
        due_date: formatOffsetDate(-3),
        created_at: new Date(now - 1000 * 60 * 60 * 52).toISOString(),
      },
    ];

    const insertStmt = db.prepare(
      `INSERT INTO todos (id, title, description, is_completed, due_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    for (const item of samples) {
      insertStmt.run(
        randomUUID(),
        item.title,
        item.description,
        item.is_completed,
        item.due_date,
        item.created_at,
        item.created_at
      );
    }
  }

  db.prepare(
    "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_initial_samples', '1')"
  ).run();
}

seedSampleTodosIfNeeded();

function mapRowToTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    is_completed: Boolean(row.is_completed),
    due_date: row.due_date ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function getTodoCounts(): TodoCounts {
  const row = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN is_completed = 0 THEN 1 ELSE 0 END), 0) AS pending,
        COALESCE(SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END), 0) AS completed
      FROM todos`
    )
    .get() as unknown as { total: number; pending: number; completed: number };

  return {
    total: Number(row?.total ?? 0),
    pending: Number(row?.pending ?? 0),
    completed: Number(row?.completed ?? 0),
  };
}

export function listTodos(filters: {
  status?: TodoFilterStatus;
  search?: string;
} = {}): Todo[] {
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (filters.status === 'pending') {
    clauses.push('is_completed = ?');
    params.push(0);
  } else if (filters.status === 'completed') {
    clauses.push('is_completed = ?');
    params.push(1);
  }

  const trimmedSearch = filters.search?.trim();
  if (trimmedSearch) {
    clauses.push("LOWER(title) LIKE LOWER(?) ESCAPE '\\'");
    params.push(`%${escapeLikePattern(trimmedSearch)}%`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const sql = `
    SELECT id, title, description, is_completed, due_date, created_at, updated_at
    FROM todos
    ${whereSql}
    ORDER BY is_completed ASC, created_at DESC
  `;

  const rows = db.prepare(sql).all(...params) as unknown as TodoRow[];
  return rows.map(mapRowToTodo);
}

export function getTodoById(id: string): Todo | null {
  const row = db
    .prepare(
      `SELECT id, title, description, is_completed, due_date, created_at, updated_at
       FROM todos
       WHERE id = ?`
    )
    .get(id) as unknown as TodoRow | undefined;

  return row ? mapRowToTodo(row) : null;
}

export function createTodo(input: CreateTodoInput): Todo {
  const now = new Date().toISOString();
  const id = randomUUID();
  const title = input.title.trim();
  const description = (input.description ?? '').trim();
  const dueDate = input.due_date ? input.due_date.trim() : null;

  db.prepare(
    `INSERT INTO todos (id, title, description, is_completed, due_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, title, description, 0, dueDate, now, now);

  const created = getTodoById(id);
  if (!created) {
    throw new Error('Failed to retrieve newly created todo.');
  }
  return created;
}

export function updateTodo(id: string, input: UpdateTodoInput): Todo | null {
  const existing = getTodoById(id);
  if (!existing) {
    return null;
  }

  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
  const nextDescription =
    input.description !== undefined ? input.description.trim() : existing.description;
  const nextDueDate =
    input.due_date !== undefined
      ? input.due_date
        ? input.due_date.trim()
        : null
      : existing.due_date;
  const nextCompleted =
    input.is_completed !== undefined ? (input.is_completed ? 1 : 0) : existing.is_completed ? 1 : 0;
  const updatedAt = new Date().toISOString();

  db.prepare(
    `UPDATE todos
     SET title = ?, description = ?, is_completed = ?, due_date = ?, updated_at = ?
     WHERE id = ?`
  ).run(nextTitle, nextDescription, nextCompleted, nextDueDate, updatedAt, id);

  return getTodoById(id);
}

export function deleteTodo(id: string): boolean {
  const result = db.prepare('DELETE FROM todos WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}
