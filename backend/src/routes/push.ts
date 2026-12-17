import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { query } from '../db.js';
import { validateBody } from '../middleware/validate.js';
import { pushEnabled } from '../services/push.js';

export const pushRouter = Router();

// Same shape as PushSubscription.toJSON() in the browser.
const subscriptionSchema = z.object({
  endpoint: z.url().max(1000),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
});

pushRouter.get('/public-key', (_req, res) => {
  if (!pushEnabled) {
    res.status(503).json({ error: 'Push notifications are not configured' });
    return;
  }
  res.json({ publicKey: config.vapidPublicKey });
});

pushRouter.post('/subscriptions', validateBody(subscriptionSchema), async (req, res) => {
  const { endpoint, keys } = req.body;
  await query(
    `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth) VALUES ($1, $2, $3, $4)
     ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
    [req.userId, endpoint, keys.p256dh, keys.auth],
  );
  res.status(201).json({ ok: true });
});

pushRouter.delete('/subscriptions', validateBody(z.object({ endpoint: z.url() })), async (req, res) => {
  await query('DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2', [req.body.endpoint, req.userId]);
  res.status(204).end();
});
