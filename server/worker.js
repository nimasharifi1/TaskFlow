import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import express from 'express';
import session from 'express-session';

const app = express();
const scrypt = promisify(crypto.scrypt);
const SESSION_SECRET = env.SESSION_SECRET;

if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET must contain at least 32 characters.');
}

app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));

// D1-backed Express session store.
class D1SessionStore extends session.Store {
  get(sid, callback) {
    (async () => {
      const row = await env.DB.prepare(
        'SELECT sess, expires FROM sessions WHERE sid = ?',
      )
        .bind(sid)
        .first();

      if (!row) return null;

      if (row.expires <= Date.now()) {
        await env.DB.prepare('DELETE FROM sessions WHERE sid = ?')
          .bind(sid)
          .run();

        return null;
      }

      return JSON.parse(row.sess);
    })()
      .then((value) => callback(null, value))
      .catch(callback);
  }

  set(sid, sess, callback) {
    const expires = sess.cookie?.expires
      ? new Date(sess.cookie.expires).getTime()
      : Date.now() + (sess.cookie?.maxAge ?? 86400000);

    env.DB.prepare(
      `
      INSERT INTO sessions (sid, sess, expires)
      VALUES (?, ?, ?)
      ON CONFLICT(sid) DO UPDATE SET
        sess = excluded.sess,
        expires = excluded.expires
    `,
    )
      .bind(sid, JSON.stringify(sess), expires)
      .run()
      .then(() => callback?.(null))
      .catch((error) => callback?.(error));
  }

  destroy(sid, callback) {
    env.DB.prepare('DELETE FROM sessions WHERE sid = ?')
      .bind(sid)
      .run()
      .then(() => callback?.(null))
      .catch((error) => callback?.(error));
  }

  touch(sid, sess, callback) {
    const expires = sess.cookie?.expires
      ? new Date(sess.cookie.expires).getTime()
      : Date.now() + (sess.cookie?.maxAge ?? 86400000);

    env.DB.prepare('UPDATE sessions SET expires = ? WHERE sid = ?')
      .bind(expires, sid)
      .run()
      .then(() => callback?.(null))
      .catch((error) => callback?.(error));
  }

  clear(callback) {
    env.DB.prepare('DELETE FROM sessions')
      .run()
      .then(() => callback?.(null))
      .catch((error) => callback?.(error));
  }
}

app.use(
  session({
    name: 'taskflow.sid',
    secret: SESSION_SECRET,
    store: new D1SessionStore(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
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

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'TaskFlow API is running on Cloudflare Workers',
  });
});

// SIGNUP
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

    const existing = await env.DB.prepare(
      'SELECT id FROM users WHERE email = ?',
    )
      .bind(normalizedEmail)
      .first();

    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists',
      });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = await scrypt(password, salt, 64);
    const passwordHash = `${salt}:${derivedKey.toString('hex')}`;

    let result;

    try {
      result = await env.DB.prepare(
        `
        INSERT INTO users (name, email, passwordHash)
        VALUES (?, ?, ?)
      `,
      )
        .bind(normalizedName, normalizedEmail, passwordHash)
        .run();
    } catch (error) {
      if (error.message?.includes('UNIQUE constraint failed')) {
        return res.status(409).json({
          error: 'An account with this email already exists',
        });
      }

      throw error;
    }

    const user = await env.DB.prepare(
      `
      SELECT id, name, email, createdAt
      FROM users WHERE id = ?
    `,
    )
      .bind(result.meta.last_row_id)
      .first();

    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    res.status(201).json({ user: publicUser(user) });
  }),
);

// LOGIN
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

    const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?')
      .bind(email.trim().toLowerCase())
      .first();

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const [salt, storedHash] = user.passwordHash.split(':');

    if (!salt || !storedHash) {
      return res.status(500).json({
        error: 'Could not verify this account',
      });
    }

    const derivedKey = await scrypt(password, salt, 64);
    const storedBuffer = Buffer.from(storedHash, 'hex');

    if (
      storedBuffer.length !== derivedKey.length ||
      !crypto.timingSafeEqual(derivedKey, storedBuffer)
    ) {
      return res.status(401).json({
        error: 'Invalid email or password',
      });
    }

    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    res.json({ user: publicUser(user) });
  }),
);

// CURRENT USER
app.get(
  '/api/auth/me',
  requireAuth,
  asyncRoute(async (req, res) => {
    const user = await env.DB.prepare(
      `
    SELECT id, name, email, createdAt
    FROM users WHERE id = ?
  `,
    )
      .bind(req.session.userId)
      .first();

    if (!user) {
      return res.status(401).json({ error: 'Please log in again' });
    }

    res.json({ user: publicUser(user) });
  }),
);

// UPDATE PROFILE
app.patch(
  '/api/auth/profile',
  requireAuth,
  asyncRoute(async (req, res) => {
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
      const result = await env.DB.prepare(
        `
        UPDATE users
        SET name = ?, email = ?
        WHERE id = ?
      `,
      )
        .bind(name.trim(), normalizedEmail, req.session.userId)
        .run();

      if (!result.meta.changes) {
        return res.status(404).json({ error: 'User not found' });
      }
    } catch (error) {
      if (error.message?.includes('UNIQUE constraint failed')) {
        return res.status(409).json({ error: 'Email is already in use' });
      }

      throw error;
    }

    const user = await env.DB.prepare(
      `
      SELECT id, name, email, createdAt
      FROM users WHERE id = ?
    `,
    )
      .bind(req.session.userId)
      .first();

    res.json({ user: publicUser(user) });
  }),
);

// CHANGE PASSWORD
app.patch(
  '/api/auth/password',
  requireAuth,
  asyncRoute(async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};

    if (
      typeof currentPassword !== 'string' ||
      !currentPassword ||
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

    const user = await env.DB.prepare(
      'SELECT passwordHash FROM users WHERE id = ?',
    )
      .bind(req.session.userId)
      .first();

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

    await env.DB.prepare('UPDATE users SET passwordHash = ? WHERE id = ?')
      .bind(passwordHash, req.session.userId)
      .run();

    res.json({ message: 'Password changed successfully' });
  }),
);

// LOGOUT
app.post(
  '/api/auth/logout',
  requireAuth,
  asyncRoute(async (req, res) => {
    await destroySession(req);

    res.clearCookie('taskflow.sid', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });

    res.status(204).end();
  }),
);

// GET TASKS

app.get(
  '/api/tasks',
  asyncRoute(async (req, res) => {
    let result;

    if (req.session.userId) {
      // Logged-in users: only their personal tasks
      result = await env.DB.prepare(
        `
        SELECT id, title, description, category, dueDate, isCompleted, userId
        FROM tasks
        WHERE userId = ?
        ORDER BY id DESC
        `,
      )
        .bind(req.session.userId)
        .all();
    } else {
      // Logged-out users: only default tasks
      result = await env.DB.prepare(
        `
        SELECT id, title, description, category, dueDate, isCompleted, userId
        FROM tasks
        WHERE userId IS NULL
        ORDER BY id DESC
        `,
      ).all();
    }

    res.json(
      result.results.map((task) => ({
        ...task,
        isCompleted: Boolean(task.isCompleted),
      })),
    );
  }),
);

// CREATE TASK
app.post(
  '/api/tasks',
  requireAuth,
  asyncRoute(async (req, res) => {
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

    const result = await env.DB.prepare(
      `
    INSERT INTO tasks
      (title, description, category, dueDate, isCompleted, userId)
    VALUES (?, ?, ?, ?, ?, ?)
  `,
    )
      .bind(
        task.title.trim(),
        task.description,
        task.category,
        task.dueDate,
        task.isCompleted ? 1 : 0,
        req.session.userId,
      )
      .run();

    res.status(201).json({
      id: Number(result.meta.last_row_id),
      ...task,
      title: task.title.trim(),
    });
  }),
);

// UPDATE TASK
app.patch(
  '/api/tasks/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }

    const existing = await env.DB.prepare(
      `
    SELECT * FROM tasks WHERE id = ? AND userId = ?
  `,
    )
      .bind(id, req.session.userId)
      .first();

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
        body.description === undefined
          ? existing.description
          : body.description,
      category: body.category === undefined ? existing.category : body.category,
      dueDate: body.dueDate === undefined ? existing.dueDate : body.dueDate,
      isCompleted:
        body.isCompleted === undefined
          ? Boolean(existing.isCompleted)
          : body.isCompleted,
    };

    if (!updated.title) {
      return res.status(400).json({
        error: 'Task title cannot be empty',
      });
    }

    await env.DB.prepare(
      `
    UPDATE tasks
    SET title = ?, description = ?, category = ?, dueDate = ?, isCompleted = ?
    WHERE id = ? AND userId = ?
  `,
    )
      .bind(
        updated.title,
        updated.description,
        updated.category,
        updated.dueDate,
        updated.isCompleted ? 1 : 0,
        id,
        req.session.userId,
      )
      .run();

    res.json({ id, ...updated });
  }),
);

// DELETE TASK
app.delete(
  '/api/tasks/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }

    const result = await env.DB.prepare(
      `
    DELETE FROM tasks WHERE id = ? AND userId = ?
  `,
    )
      .bind(id, req.session.userId)
      .run();

    if (result.meta.changes === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.status(204).end();
  }),
);

// Error handler
app.use((error, req, res, next) => {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({
    error: 'An unexpected server error occurred',
  });
});

// Cloudflare's Express integration.
app.listen(3000);

const handleExpress = httpServerHandler({ port: 3000 });

// API requests go to Express; all other requests go to Vite's built assets.
export default {
  fetch(request, _env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      return handleExpress.fetch(request, _env, ctx);
    }

    return env.ASSETS.fetch(request);
  },
};
