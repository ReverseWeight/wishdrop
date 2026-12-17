import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { validateBody } from '../middleware/validate.js';
import { getGameInfo } from '../services/itad.js';
import { checkPrices } from '../services/priceJob.js';
import { importHistory } from '../services/priceHistory.js';

export const wishlistRouter = Router();

const shopsSchema = z.array(z.string().min(1).max(50)).max(20);

const addSchema = z.object({
  itadId: z.string().min(1).max(64),
  targetPriceCents: z.number().int().positive().max(100000),
  shops: shopsSchema.default([]),
});

const updateSchema = z.object({
  targetPriceCents: z.number().int().positive().max(100000).optional(),
  shops: shopsSchema.optional(),
});

// For each item we also return the best current price, taken from the last check of that game.
const LIST_SQL = `
  SELECT w.id, w.target_price_cents AS "targetPriceCents", w.shops, w.created_at AS "createdAt",
         g.id AS "gameId", g.title, g.cover_url AS "coverUrl", g.last_checked_at AS "lastCheckedAt",
         p.shop, p.price_cents AS "priceCents", p.regular_cents AS "regularCents",
         p.cut_pct AS "cutPct", p.url
  FROM wishlist_items w
  JOIN games g ON g.id = w.game_id
  LEFT JOIN LATERAL (
    SELECT s.* FROM price_snapshots s
    WHERE s.game_id = g.id
      AND s.fetched_at = g.last_checked_at
      AND (cardinality(w.shops) = 0 OR s.shop = ANY(w.shops))
    ORDER BY s.price_cents
    LIMIT 1
  ) p ON true
  WHERE w.user_id = $1`;

wishlistRouter.get('/', async (req, res) => {
  const rows = await query(`${LIST_SQL} ORDER BY w.created_at DESC`, [req.userId]);
  res.json(rows);
});

wishlistRouter.post('/', validateBody(addSchema), async (req, res) => {
  const { itadId, targetPriceCents, shops } = req.body;

  // The game is saved once and shared by every user who follows it.
  let games = await query('SELECT id FROM games WHERE itad_id = $1', [itadId]);
  if (games.length === 0) {
    const info = await getGameInfo(itadId);
    games = await query(
      `INSERT INTO games (itad_id, steam_appid, title, cover_url) VALUES ($1, $2, $3, $4)
       ON CONFLICT (itad_id) DO UPDATE SET title = EXCLUDED.title
       RETURNING id`,
      [info.itadId, info.steamAppId, info.title, info.coverUrl],
    );
    // New game: past prices for the chart. If ITAD fails the game is added anyway.
    await importHistory(games[0].id, itadId).catch((err) => console.error('history import failed', err.message));
  }
  const gameId = games[0].id;

  try {
    const inserted = await query(
      'INSERT INTO wishlist_items (user_id, game_id, target_price_cents, shops) VALUES ($1, $2, $3, $4) RETURNING id',
      [req.userId, gameId, targetPriceCents, shops],
    );
    // First price check right away, so the card does not stay empty until the next scheduled run.
    await checkPrices([gameId]).catch((err) => console.error('first price check failed', err.message));

    const rows = await query(`${LIST_SQL} AND w.id = $2`, [req.userId, inserted[0].id]);
    res.status(201).json(rows[0]);
  } catch (err: any) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Game already in your wishlist' });
      return;
    }
    throw err;
  }
});

wishlistRouter.patch('/:id', validateBody(updateSchema), async (req, res) => {
  const { targetPriceCents, shops } = req.body;
  // COALESCE keeps the old value when a field is not sent. notified_at is reset
  // so the user gets a new alert with the new settings.
  const rows = await query(
    `UPDATE wishlist_items
     SET target_price_cents = COALESCE($1, target_price_cents), shops = COALESCE($2, shops), notified_at = NULL
     WHERE id = $3 AND user_id = $4
     RETURNING id`,
    [targetPriceCents ?? null, shops ?? null, Number(req.params.id), req.userId],
  );
  if (rows.length === 0) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const updated = await query(`${LIST_SQL} AND w.id = $2`, [req.userId, rows[0].id]);
  res.json(updated[0]);
});

wishlistRouter.delete('/:id', async (req, res) => {
  const rows = await query('DELETE FROM wishlist_items WHERE id = $1 AND user_id = $2 RETURNING id', [
    Number(req.params.id),
    req.userId,
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.status(204).end();
});
