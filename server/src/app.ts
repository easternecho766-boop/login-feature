import express, { type NextFunction, type Request, type Response } from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config, DAY, MINUTE } from './config.js';
import { pool, findUserById, findUserByUsername } from './db.js';
import { messages, validateLogin } from './validation.js';

declare module 'express-session' {
  interface SessionData {
    userId?: number;
    rememberMe?: boolean;
    lastActivity?: number;
  }
}

// Used when the username doesn't exist, so a failed login takes about as long either way.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const publicUser = (u: { id: number; username: string; display_name: string }) => ({
  id: u.id,
  username: u.username,
  displayName: u.display_name,
});

export function createApp() {
  const app = express();
  const PgStore = connectPgSimple(session);
  const idleMs = config.idleTimeoutMinutes * MINUTE;

  app.use(express.json({ limit: '10kb' }));
  app.use(
    session({
      name: 'sid',
      store: new PgStore({ pool, tableName: 'user_sessions' }),
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      rolling: true, // every request pushes the cookie expiry back
      cookie: { httpOnly: true, sameSite: 'lax', secure: config.secureCookies },
    }),
  );

  // Checks the session on every API call that needs a logged-in user.
  function requireLogin(req: Request, res: Response, next: NextFunction) {
    const s = req.session;
    if (!s.userId) {
      res.status(401).json({ code: 'not_logged_in', message: messages.notLoggedIn });
      return;
    }
    const idleFor = Date.now() - (s.lastActivity ?? 0);
    if (!s.rememberMe && idleFor > idleMs) {
      s.destroy(() => {
        res.clearCookie('sid');
        res.status(401).json({ code: 'session_expired', message: messages.sessionExpired });
      });
      return;
    }
    s.lastActivity = Date.now();
    next();
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/login', async (req, res, next) => {
    try {
      const { username, password, rememberMe, errors } = validateLogin(req.body);
      if (errors.username || errors.password) {
        res.status(422).json({ code: 'validation_error', message: 'Please fix the highlighted fields.', errors });
        return;
      }

      const user = await findUserByUsername(username);
      const passwordOk = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
      if (!user || !passwordOk) {
        res.status(401).json({ code: 'wrong_credentials', message: messages.wrongCredentials });
        return;
      }

      // New session id on login
      req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.userId = user.id;
        req.session.rememberMe = rememberMe;
        req.session.lastActivity = Date.now();
        // Remember me: the cookie lasts 30 days.
        // Otherwise it is a browser-session cookie (gone when the browser closes), and the
        // server ends the session after the idle timeout, so the page can say it expired.
        req.session.cookie.maxAge = rememberMe ? config.rememberMeDays * DAY : undefined;
        req.session.save((saveErr) => {
          if (saveErr) return next(saveErr);
          res.status(200).json({ user: publicUser(user), rememberMe });
        });
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/logout', (req, res, next) => {
    if (!req.session.userId) {
      res.clearCookie('sid');
      res.status(200).json({ message: 'You have been logged out.' });
      return;
    }
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie('sid');
      res.status(200).json({ message: 'You have been logged out.' });
    });
  });

  app.get('/api/me', requireLogin, async (req, res, next) => {
    try {
      const user = await findUserById(req.session.userId!);
      if (!user) {
        req.session.destroy(() => {
          res.clearCookie('sid');
          res.status(401).json({ code: 'not_logged_in', message: messages.notLoggedIn });
        });
        return;
      }
      res.json({ user: publicUser(user), rememberMe: req.session.rememberMe === true });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ code: 'not_found', message: 'Not found.' });
  });

  // Serve the built React app (web/dist) for every other page.
  const here = path.dirname(fileURLToPath(import.meta.url));
  const webDist = path.resolve(here, '../../web/dist');
  if (fs.existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
  }

  // Bad JSON and unexpected errors
  app.use((err: Error & { type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.type === 'entity.parse.failed') {
      res.status(400).json({ code: 'bad_request', message: 'The request body is not valid JSON.' });
      return;
    }
    console.error(err);
    res.status(500).json({ code: 'server_error', message: 'Something went wrong. Please try again.' });
  });

  return app;
}
