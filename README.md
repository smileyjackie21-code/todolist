# Taskflow — Minimal Todo Management MVP

A clean, responsive full-stack Todo List application built with React, TypeScript, Tailwind CSS, Express, and persistent SQLite storage (`node:sqlite`).

## Architecture & Project Structure

- **Frontend (`/src`)**: Modular React 19 SPA styled with Tailwind CSS v4. Communicates with the backend via a typed REST API client (`src/services/todoApi.ts`).
- **Backend (`/server` & `/server.ts`)**: Express server running on port `3000` exposing `/api/todos` REST endpoints with input validation, error handling, and Vite middleware integration in development.
- **Database (`/server/db.ts`)**: Persistent SQLite database stored at `data/todos.db` using parameterized prepared statements.

```text
├── server.ts                        # Express + Vite entry point (port 3000)
├── server/
│   ├── db.ts                        # SQLite schema & parameterized CRUD repository
│   └── routes/
│       └── todos.ts                 # /api/todos REST endpoints & validation
├── src/
│   ├── App.tsx                      # Main dashboard state & layout
│   ├── index.css                    # Tailwind CSS v4 & typography tokens
│   ├── types/
│   │   └── todo.ts                  # Shared TypeScript interfaces
│   ├── services/
│   │   └── todoApi.ts               # REST API client
│   ├── utils/
│   │   └── date.ts                  # Date formatting & due-date urgency helpers
│   └── components/
│       ├── Header.tsx               # Top bar navigation & Add Todo CTA
│       ├── StatsBar.tsx             # Total, Pending, and Completed stat cards
│       ├── Toolbar.tsx              # Search input & status filter tabs
│       ├── TodoList.tsx             # Task list, loading skeletons, error & empty states
│       ├── TodoItem.tsx             # Individual task row with checkbox & actions
│       ├── TodoFormModal.tsx        # Create & Edit modal with validation
│       ├── ConfirmDeleteModal.tsx   # Delete confirmation dialog
│       └── Toast.tsx                # Transient feedback notification
├── index.html
├── package.json
└── README.md
```

## Database Schema

Table: `todos` (stored in `data/todos.db`)

| Column        | Type    | Constraints                 |
| ------------- | ------- | --------------------------- |
| `id`          | TEXT    | PRIMARY KEY (UUID)          |
| `title`       | TEXT    | NOT NULL                    |
| `description` | TEXT    | NOT NULL DEFAULT `''`       |
| `is_completed`| INTEGER | NOT NULL DEFAULT `0` (`0/1`)|
| `due_date`    | TEXT    | Nullable (`YYYY-MM-DD`)     |
| `created_at`  | TEXT    | NOT NULL (ISO 8601)         |
| `updated_at`  | TEXT    | NOT NULL (ISO 8601)         |

## REST API Endpoints

- `GET /api/todos` — List todos with optional `?status=all|pending|completed` and `?search=<title>` query parameters. Returns `{ todos, counts }`.
- `GET /api/todos/:id` — Retrieve a single todo by ID.
- `POST /api/todos` — Create a new todo (`title` required, `description` and `due_date` optional).
- `PUT /api/todos/:id` — Update `title`, `description`, `due_date`, or `is_completed`.
- `DELETE /api/todos/:id` — Delete a todo by ID.

## Setup & Execution

### Prerequisites

- Node.js `v22.14+` (uses built-in `node:sqlite`)
- npm

### Install Dependencies

```bash
npm install
```

### Run in Development

```bash
npm run dev
```

The application and API will be available at `http://localhost:3000`.

### Typecheck & Build for Production

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```
