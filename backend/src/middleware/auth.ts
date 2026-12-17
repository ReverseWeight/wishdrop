import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../services/tokens.js';

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.access_token;
  const userId = token ? verifyAccessToken(token) : null;
  if (!userId) {
    res.status(401).json({ error: 'Not logged in' });
    return;
  }
  req.userId = userId;
  next();
}
