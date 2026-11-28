import Database from 'better-sqlite3';
import path from 'node:path';
import process from 'node:process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const databasePath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(__dirname, 'taskflow.db');

fs.mkdirSync(path.dirname(databasePath), { recursive: true });

const db = new Database(databasePath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Users
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Preserve the existing tasks table and its data.
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Personal',
    dueDate TEXT NOT NULL DEFAULT '',
    isCompleted INTEGER NOT NULL DEFAULT 0
  )
`);

// Add ownership to an existing tasks table without deleting tasks.
const taskColumns = db.prepare('PRAGMA table_info(tasks)').all();
const hasUserId = taskColumns.some((column) => column.name === 'userId');

if (!hasUserId) {
  db.exec(`
    ALTER TABLE tasks
    ADD COLUMN userId INTEGER REFERENCES users(id)
  `);
}

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_tasks_userId
  ON tasks(userId)
`);

// Persistent server-side sessions.
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT PRIMARY KEY,
    sess TEXT NOT NULL,
    expires INTEGER NOT NULL
  )
`);

db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());

export default db;
