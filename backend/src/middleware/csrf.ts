import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// Double submit cookie: the frontend reads the csrf_token cookie and sends it back
// in the X-CSRF-Token header. Another site can make the browser send our cookies,
// but it cannot read them, so it cannot set the header.
export function issueCsrfToken(req: Request, res: Response) {
  let token = req.cookies?.csrf_token;
  if (!token) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie('csrf_token', token, { sameSite: 'lax', secure: config.isProduction, path: '/' });
  }
  res.json({ csrfToken: token });
}

export function checkCsrf(req: Request, res: Response, next: NextFunction) {
  if (SAFE_METHODS.includes(req.method)) return next();

  const cookie = req.cookies?.csrf_token ?? '';
  const header = req.get('X-CSRF-Token') ?? '';
  const valid =
    cookie.length > 0 &&
    cookie.length === header.length &&
    crypto.timingSafeEqual(Buffer.from(cookie), Buffer.from(header));

  if (!valid) {
    res.status(403).json({ error: 'Invalid CSRF token' });
    return;
  }
  next();
}
