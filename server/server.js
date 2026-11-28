import 'dotenv/config';

import process from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import db from './database.js';

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDist = path.resolve(__dirname, '../dist');
const PORT = process.env.PORT || 3001;

const scrypt = promisify(crypto.scrypt);
const isProduction = process.env.NODE_ENV === 'production';
app.set('trust proxy', 1);
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  throw new Error(
    'SESSION_SECRET is missing or too short. Configure it in server/.env.',
  );
}

if (!isProduction) {
  app.use(
    cors({
      origin: 'http://localhost:5173',
      credentials: true,
    }),
  );
}

app.use(express.json({ limit: '20kb' }));

class SQLiteSessionStore extends session.Store {
  constructor(database) {
    super();
    this.db = database;

    this.getStatement = database.prepare(
      'SELECT sess, expires FROM sessions WHERE sid = ?',
    );

    this.setStatement = database.prepare(`
      INSERT INTO sessions (sid, sess, expires)
      VALUES (?, ?, ?)
      ON CONFLICT(sid) DO UPDATE SET
        sess = excluded.sess,
        expires = excluded.expires
    `);

    this.deleteStatement = database.prepare(
      'DELETE FROM sessions WHERE sid = ?',
    );

    this.touchStatement = database.prepare(
      'UPDATE sessions SET expires = ? WHERE sid = ?',
    );
  }

  get(sid, callback) {
    try {
      const row = this.getStatement.get(sid);

      if (!row) return callback(null, null);

      if (row.expires <= Date.now()) {
        this.deleteStatement.run(sid);
        return callback(null, null);
      }

      callback(null, JSON.parse(row.sess));
    } catch (error) {
      callback(error);
    }
  }

  set(sid, sess, callback) {
    try {
      const expires = sess.cookie?.expires
        ? new Date(sess.cookie.expires).getTime()
        : Date.now() + (sess.cookie?.maxAge ?? 24 * 60 * 60 * 1000);

      this.setStatement.run(sid, JSON.stringify(sess), expires);
      callback?.(null);
    } catch (error) {
      callback?.(error);
    }
  }

  destroy(sid, callback) {
    try {
      this.deleteStatement.run(sid);
      callback?.(null);
    } catch (error) {
      callback?.(error);
    }
  }

  touch(sid, sess, callback) {
    try {
      const expires = sess.cookie?.expires
        ? new Date(sess.cookie.expires).getTime()
        : Date.now() + (sess.cookie?.maxAge ?? 24 * 60 * 60 * 1000);

      this.touchStatement.run(expires, sid);
      callback?.(null);
    } catch (error) {
      callback?.(error);
    }
  }

  clear(callback) {
    try {
      this.db.prepare('DELETE FROM sessions').run();
      callback?.(null);
    } catch (error) {
      callback?.(error);
    }
  }
}

app.use(
  session({
    name: 'taskflow.sid',
    secret: SESSION_SECRET,
    store: new SQLiteSessionStore(db),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in first' });
  }

  next();
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function validateTaskData(body, allowMissing = false) {
  const stringFields = ['title', 'description', 'category', 'dueDate'];

  for (const field of stringFields) {
    if (body[field] === undefined && allowMissing) continue;

    if (typeof body[field] !== 'string') {
      return `${field} must be a string`;
    }
  }

  if (
    body.title !== undefined &&
    (!body.title.trim() || body.title.trim().length > 200)
  ) {
    return 'Title must contain 1–200 characters';
  }

  if (body.description !== undefined && body.description.length > 5000) {
    return 'Description is too long';
  }

  if (body.category !== undefined && body.category.length > 100) {
    return 'Category is too long';
  }

  if (body.dueDate !== undefined && body.dueDate.length > 30) {
    return 'Due date is too long';
  }

  if (body.isCompleted !== undefined && typeof body.isCompleted !== 'boolean') {
    return 'isCompleted must be a boolean';
  }

  return null;
}
if (isProduction) {
  app.use(express.static(clientDist));

  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }

    res.sendFile(path.join(clientDist, 'index.html'));
  });
}
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'TaskFlow API is running' });
});

app.post(
  '/api/auth/signup',
  asyncRoute(async (req, res) => {
    const { name, email, password } = req.body ?? {};

    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({
        error: 'Name must contain 1–100 characters',
      });
    }

    if (
      typeof email !== 'string' ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({ error: 'Enter a valid email address' });
    }

    if (
      typeof password !== 'string' ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        error: 'Password must contain 8–128 characters',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();

    if (
      db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail)
    ) {
      return res.status(409).json({
        error: 'An account with this email already exists',
      });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = await scrypt(password, salt, 64);

    const passwordHash = `${salt}:${derivedKey.toString('hex')}`;

    const createUser = db.transaction(() => {
      const result = db
        .prepare(
          `
          INSERT INTO users (name, email, passwordHash)
          VALUES (?, ?, ?)
        `,
        )
        .run(normalizedName, normalizedEmail, passwordHash);

      const user = db
        .prepare(
          `
          SELECT id, name, email, createdAt
          FROM users WHERE id = ?
        `,
        )
        .get(result.lastInsertRowid);

      return user;
    });

    let user;

    try {
      user = createUser();
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({
          error: 'An account with this email already exists',
        });
      }
      throw error;
    }

    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    res.status(201).json({ user: publicUser(user) });
  }),
);

app.post(
  '/api/auth/login',
  asyncRoute(async (req, res) => {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      email.length > 254 ||
      password.length > 128
    ) {
      return res.status(400).json({ error: 'Enter your email and password' });
    }

    const user = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.trim().toLowerCase());

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const [salt, storedHash] = user.passwordHash.split(':');

    if (!salt || !storedHash) {
      return res.status(500).json({ error: 'Could not verify this account' });
    }

    const derivedKey = await scrypt(password, salt, 64);
    const storedBuffer = Buffer.from(storedHash, 'hex');

    if (
      storedBuffer.length !== derivedKey.length ||
      !crypto.timingSafeEqual(derivedKey, storedBuffer)
    ) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    res.json({ user: publicUser(user) });
  }),
);

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = db
    .prepare(
      `
      SELECT id, name, email, createdAt
      FROM users WHERE id = ?
    `,
    )
    .get(req.session.userId);

  if (!user) {
    return res.status(401).json({ error: 'Please log in again' });
  }

  res.json({ user: publicUser(user) });
});

app.patch('/api/auth/profile', requireAuth, (req, res) => {
  const { name, email } = req.body ?? {};

  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({
      error: 'Name must contain 1–100 characters',
    });
  }

  if (
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({ error: 'Enter a valid email address' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const result = db
      .prepare(
        `
      UPDATE users
      SET name = ?, email = ?
      WHERE id = ?
    `,
      )
      .run(name.trim(), normalizedEmail, req.session.userId);

    if (!result.changes) {
      return res.status(404).json({ error: 'User not found' });
    }
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Email is already in use' });
    }
    throw error;
  }

  const user = db
    .prepare(
      `
    SELECT id, name, email, createdAt
    FROM users WHERE id = ?
  `,
    )
    .get(req.session.userId);

  res.json({ user: publicUser(user) });
});

app.patch(
  '/api/auth/password',
  requireAuth,
  asyncRoute(async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};

    if (
      typeof currentPassword !== 'string' ||
      currentPassword.length === 0 ||
      currentPassword.length > 128
    ) {
      return res.status(400).json({
        error: 'Enter your current password',
      });
    }

    if (
      typeof newPassword !== 'string' ||
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {
      return res.status(400).json({
        error: 'New password must contain 8–128 characters',
      });
    }

    const user = db
      .prepare('SELECT passwordHash FROM users WHERE id = ?')
      .get(req.session.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [salt, storedHash] = user.passwordHash.split(':');

    if (!salt || !storedHash) {
      return res.status(500).json({
        error: 'Could not verify your current password',
      });
    }

    const currentHash = await scrypt(currentPassword, salt, 64);
    const storedBuffer = Buffer.from(storedHash, 'hex');

    if (
      storedBuffer.length !== currentHash.length ||
      !crypto.timingSafeEqual(currentHash, storedBuffer)
    ) {
      return res.status(401).json({
        error: 'Your current password is incorrect',
      });
    }

    const newSalt = crypto.randomBytes(16).toString('hex');
    const newHash = await scrypt(newPassword, newSalt, 64);
    const passwordHash = `${newSalt}:${newHash.toString('hex')}`;

    db.prepare('UPDATE users SET passwordHash = ? WHERE id = ?').run(
      passwordHash,
      req.session.userId,
    );

    res.json({ message: 'Password changed successfully' });
  }),
);

app.post(
  '/api/auth/logout',
  requireAuth,
  asyncRoute(async (req, res) => {
    await destroySession(req);

    res.clearCookie('taskflow.sid', {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
    });

    res.status(204).end();
  }),
);

app.get('/api/tasks', (req, res) => {
  let tasks;

  if (req.session.userId) {
    // Logged in: get only this user's tasks.
    tasks = db
      .prepare(
        `
        SELECT id, title, description, category, dueDate, isCompleted
        FROM tasks
        WHERE userId = ?
        ORDER BY id DESC
      `,
      )
      .all(req.session.userId);
  } else {
    // Logged out: get the starter tasks.
    tasks = db
      .prepare(
        `
        SELECT id, title, description, category, dueDate, isCompleted
        FROM tasks
        WHERE userId IS NULL
        ORDER BY id DESC
      `,
      )
      .all();
  }

  res.json(
    tasks.map((task) => ({
      ...task,
      isCompleted: Boolean(task.isCompleted),
    })),
  );
});

app.post('/api/tasks', requireAuth, (req, res) => {
  const body = req.body ?? {};
  const task = {
    title: body.title,
    description: body.description ?? '',
    category: body.category ?? 'Personal',
    dueDate: body.dueDate ?? '',
    isCompleted: body.isCompleted ?? false,
  };

  const validationError = validateTaskData(task);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const result = db
    .prepare(
      `
    INSERT INTO tasks
      (title, description, category, dueDate, isCompleted, userId)
    VALUES (?, ?, ?, ?, ?, ?)
  `,
    )
    .run(
      task.title.trim(),
      task.description,
      task.category,
      task.dueDate,
      task.isCompleted ? 1 : 0,
      req.session.userId,
    );

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    ...task,
    title: task.title.trim(),
  });
});

app.patch('/api/tasks/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  const existing = db
    .prepare(
      `
    SELECT * FROM tasks WHERE id = ? AND userId = ?
  `,
    )
    .get(id, req.session.userId);

  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const body = req.body ?? {};
  const validationError = validateTaskData(body, true);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const updated = {
    title: body.title === undefined ? existing.title : body.title.trim(),
    description:
      body.description === undefined ? existing.description : body.description,
    category: body.category === undefined ? existing.category : body.category,
    dueDate: body.dueDate === undefined ? existing.dueDate : body.dueDate,
    isCompleted:
      body.isCompleted === undefined
        ? Boolean(existing.isCompleted)
        : body.isCompleted,
  };

  if (!updated.title) {
    return res.status(400).json({ error: 'Task title cannot be empty' });
  }

  db.prepare(
    `
    UPDATE tasks
    SET title = ?, description = ?, category = ?, dueDate = ?, isCompleted = ?
    WHERE id = ? AND userId = ?
  `,
  ).run(
    updated.title,
    updated.description,
    updated.category,
    updated.dueDate,
    updated.isCompleted ? 1 : 0,
    id,
    req.session.userId,
  );

  res.json({ id, ...updated });
});

app.delete('/api/tasks/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  const result = db
    .prepare(
      `
    DELETE FROM tasks WHERE id = ? AND userId = ?
  `,
    )
    .run(id, req.session.userId);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.status(204).end();
});

app.use((error, req, res, next) => {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({ error: 'An unexpected server error occurred' });
});
console.log(
  'Task ownership:',
  db
    .prepare(
      `
    SELECT userId, COUNT(*) AS count
    FROM tasks
    GROUP BY userId
  `,
    )
    .all(),
);
app.listen(PORT, () => {
  console.log(`TaskFlow API running at http://localhost:${PORT}`);
});
