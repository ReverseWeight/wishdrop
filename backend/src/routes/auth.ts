import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import argon2 from 'argon2';
import { z } from 'zod';
import { query } from '../db.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { issueCsrfToken } from '../middleware/csrf.js';
import { clearSessionCookies, setSessionCookies, sha256 } from '../services/tokens.js';

export const authRouter = Router();

const credentials = z.object({
  email: z.email().max(254).transform((e) => e.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

// Max 10 attempts every 15 minutes per IP, against brute force.
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

// Used when the email does not exist, so a wrong email takes as long as a wrong password.
const dummyHash = await argon2.hash('not-a-real-password', { type: argon2.argon2id });

authRouter.get('/csrf', issueCsrfToken);

authRouter.post('/register', validateBody(credentials), async (req, res) => {
  const { email, password } = req.body;
  // argon2id adds a random salt and stores it inside the hash string.
  const hash = await argon2.hash(password, { type: argon2.argon2id });
  try {
    const rows = await query('INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email', [email, hash]);
    await setSessionCookies(res, rows[0].id);
    res.status(201).json(rows[0]);
  } catch (err: any) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    throw err;
  }
});

authRouter.post('/login', loginLimiter, validateBody(credentials), async (req, res) => {
  const { email, password } = req.body;
  const rows = await query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
  const user = rows[0];
  const ok = await argon2.verify(user?.password_hash ?? dummyHash, password);

  if (!user || !ok) {
    res.status(401).json({ error: 'Wrong email or password' });
    return;
  }
  await setSessionCookies(res, user.id);
  res.json({ id: user.id, email: user.email });
});

authRouter.post('/refresh', async (req, res) => {
  const token = req.cookies?.refresh_token;
  if (!token) {
    res.status(401).json({ error: 'Not logged in' });
    return;
  }
  // Rotation: the old refresh token is revoked and a new one is issued.
  const rows = await query(
    `UPDATE refresh_tokens SET revoked_at = now()
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()
     RETURNING user_id`,
    [sha256(token)],
  );
  if (rows.length === 0) {
    clearSessionCookies(res);
    res.status(401).json({ error: 'Session expired' });
    return;
  }
  await setSessionCookies(res, rows[0].user_id);
  res.status(204).end();
});

authRouter.post('/logout', async (req, res) => {
  const token = req.cookies?.refresh_token;
  if (token) {
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1', [sha256(token)]);
  }
  clearSessionCookies(res);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const rows = await query('SELECT id, email FROM users WHERE id = $1', [req.userId]);
  if (rows.length === 0) {
    res.status(401).json({ error: 'Not logged in' });
    return;
  }
  res.json(rows[0]);
});
