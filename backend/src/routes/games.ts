import { Router } from 'express';
import { query } from '../db.js';
import { searchGames, type GameSearchResult } from '../services/itad.js';
import { fromDate, lowestPriceOverTime } from '../services/priceHistory.js';

export const gamesRouter = Router();

// Small in-memory cache, so typing the same search twice does not call ITAD again.
const searchCache = new Map<string, { at: number; results: GameSearchResult[] }>();
const CACHE_MS = 10 * 60 * 1000;

gamesRouter.get('/search', async (req, res) => {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  if (q.length < 2 || q.length > 100) {
    res.status(400).json({ error: 'Search must be between 2 and 100 characters' });
    return;
  }
  const cached = searchCache.get(q);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    res.json(cached.results);
    return;
  }
  const results = await searchGames(q);
  searchCache.set(q, { at: Date.now(), results });
  res.json(results);
});

// Price history for the chart: the lowest price over time, only in the chosen shops
// (?shops=Steam,GOG; none = every shop).
gamesRouter.get('/:id/prices', async (req, res) => {
  const gameId = Number(req.params.id);
  const days = Math.min(Number(req.query.days ?? 90) || 90, 365);
  const shops = String(req.query.shops ?? '').split(',').filter((s) => s !== '').slice(0, 20);
  if (!Number.isInteger(gameId)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  // All the rows, not only the last `days`: we need to know the price each shop had before the period.
  const rows = await query(
    `SELECT fetched_at AS "fetchedAt", shop, price_cents AS "priceCents"
     FROM price_snapshots
     WHERE game_id = $1 AND (cardinality($2::text[]) = 0 OR shop = ANY($2))
     ORDER BY fetched_at`,
    [gameId, shops],
  );
  const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  res.json(fromDate(lowestPriceOverTime(rows), from));
});
