import crypto from 'node:crypto';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';

const ACCESS_MINUTES = 15;

export function createAccessToken(userId: number) {
  return jwt.sign({ sub: String(userId) }, config.jwtAccessSecret, { expiresIn: `${ACCESS_MINUTES}m` });
}

export function verifyAccessToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, config.jwtAccessSecret) as jwt.JwtPayload;
    return Number(payload.sub);
  } catch {
    return null;
  }
}

export function sha256(value: string) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

// The refresh token is a random string, not a JWT: we only store its hash,
// so it can be revoked on logout and a stolen database copy is useless.
export async function createRefreshToken(userId: number) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + config.refreshTokenDays * 24 * 60 * 60 * 1000);
  await query('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [
    userId,
    sha256(token),
    expiresAt,
  ]);
  return { token, expiresAt };
}

// HttpOnly: JavaScript in the page cannot read the cookies, so an XSS bug cannot steal the session.
// SameSite=Lax: the browser does not send them on cross-site POSTs (first CSRF defence).
export async function setSessionCookies(res: Response, userId: number) {
  const refresh = await createRefreshToken(userId);
  const common = { httpOnly: true, secure: config.isProduction, sameSite: 'lax' as const };

  res.cookie('access_token', createAccessToken(userId), {
    ...common,
    path: '/',
    maxAge: ACCESS_MINUTES * 60 * 1000,
  });
  res.cookie('refresh_token', refresh.token, {
    ...common,
    path: '/api/auth',
    expires: refresh.expiresAt,
  });
}

export function clearSessionCookies(res: Response) {
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('refresh_token', { path: '/api/auth' });
}
