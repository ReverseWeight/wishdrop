import * as webpush from 'web-push';
import { config } from '../config.js';
import { query } from '../db.js';

export const pushEnabled = Boolean(config.vapidPublicKey && config.vapidPrivateKey);

// VAPID keys prove to the browser push service (Google, Mozilla, Apple) that the message comes from us.
if (pushEnabled) {
  webpush.setVapidDetails(config.vapidSubject, config.vapidPublicKey, config.vapidPrivateKey);
}

export interface PushMessage {
  title: string;
  body: string;
  url: string;
}

export async function sendPushToUser(userId: number, message: PushMessage) {
  if (!pushEnabled) return;
  const subs = await query('SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1', [userId]);

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(message),
      );
    } catch (err: any) {
      // 404/410 = the user removed the permission or uninstalled the app.
      if (err.statusCode === 404 || err.statusCode === 410) {
        await query('DELETE FROM push_subscriptions WHERE id = $1', [sub.id]);
      } else {
        console.error('push failed', err.statusCode ?? err.message);
      }
    }
  }
}
