import 'dotenv/config';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  clearSessionCookie,
  hashPassword,
  isAuth,
  loginSchema,
  registerSchema,
  setSessionCookie,
  verifyPassword,
} from './server/auth.ts';
import {
  getDatabaseErrorInfo,
  hasDatabasePlaceholder,
  isDatabaseConfigured,
  prisma,
} from './server/prisma.ts';
import {
  createDbSession,
  deleteDbSession,
  isAllowedRequestOrigin,
  SESSION_COOKIE_NAME,
} from './server/session.ts';

const app = express();

// Required so Express emits Secure cookies behind AI Studio's TLS-terminating Nginx proxy
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));
app.use(cookieParser());

function checkMutationOrigin(req: Request, res: Response): boolean {
  const origin = req.headers.origin;
  if (!origin || !isAllowedRequestOrigin(origin)) {
    res.status(403).json({ error: 'Forbidden request origin.' });
    return false;
  }
  return true;
}

// Health / session check (never throws 401 noise on public homepage browsing)
app.get('/api/auth/me', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.json({
      authenticated: false,
      user: null,
      configured: false,
    });
    return;
  }

  const user = await isAuth(req);
  res.json({
    authenticated: Boolean(user),
    user,
    configured: true,
  });
});

// Protected profile endpoint verifying auth server-side via isAuth()
app.get('/api/auth/profile', async (req, res) => {
  const user = await isAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Please login first.' });
    return;
  }
  res.json({ user });
});

// Email & password registration
app.post('/api/auth/register', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({
      error: hasDatabasePlaceholder()
        ? 'Your DATABASE_URL still uses a placeholder password (such as <db_password> or YOUR_PASSWORD). Update it in Settings → Secrets with your real MongoDB Atlas Database Access password.'
        : 'DATABASE_URL is not configured yet. Add your MongoDB URI in Settings → Secrets.',
    });
    return;
  }

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? 'Please check your registration details.';
    res.status(400).json({ error: firstMessage });
    return;
  }

  const { name, email, password } = parsed.data;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const createdUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        provider: 'credentials',
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        provider: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(201).json({
      user: createdUser,
      message: 'Your account has been created successfully.',
    });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Register error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Email & password login
app.post('/api/auth/login', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({
      error: hasDatabasePlaceholder()
        ? 'Your DATABASE_URL still uses a placeholder password (such as <db_password> or YOUR_PASSWORD). Update it in Settings → Secrets with your real MongoDB Atlas Database Access password.'
        : 'DATABASE_URL is not configured yet. Add your MongoDB URI in Settings → Secrets.',
    });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstMessage = parsed.error.issues[0]?.message ?? 'Invalid email or password.';
    res.status(400).json({ error: firstMessage });
    return;
  }

  const { email, password, rememberMe } = parsed.data;

  try {
    const userRecord = await prisma.user.findUnique({ where: { email } });
    if (!userRecord || !userRecord.password) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await verifyPassword(password, userRecord.password);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const { rawSessionId } = await createDbSession(userRecord.id);
    setSessionCookie(res, rawSessionId, rememberMe);

    const safeUser = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      image: userRecord.image,
      provider: userRecord.provider,
      createdAt: userRecord.createdAt,
      updatedAt: userRecord.updatedAt,
    };

    res.json({ user: safeUser });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Login error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Logout
app.post('/api/auth/logout', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  const rawSessionId =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
      ? req.cookies[SESSION_COOKIE_NAME]
      : undefined;

  if (isDatabaseConfigured() && rawSessionId) {
    try {
      await deleteDbSession(rawSessionId);
    } catch (err) {
      console.error('Logout DB cleanup error:', err);
    }
  }

  clearSessionCookie(res);
  res.json({ ok: true });
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Alder Café server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
