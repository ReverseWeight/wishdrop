import { query } from '../db.js';
import { getPriceHistory } from './itad.js';

const HISTORY_DAYS = 365;

// Saves the last year of price changes of a new game, so the chart is not empty
// until our job has checked the price for a few days.
export async function importHistory(gameId: number, itadId: string) {
  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000);
  const changes = await getPriceHistory(itadId, since);
  for (const c of changes) {
    await query(
      `INSERT INTO price_snapshots (game_id, shop, price_cents, regular_cents, cut_pct, fetched_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [gameId, c.shop, c.priceCents, c.regularCents, c.cutPct, c.changedAt],
    );
  }
}

export interface Snapshot {
  fetchedAt: Date;
  shop: string;
  priceCents: number;
}

// Snapshots are price changes of single shops. A shop keeps its price until the
// next change, so at each moment we take the cheapest of the last known prices.
// The rows must be ordered by time.
export function lowestPriceOverTime(rows: Snapshot[]) {
  const lastPrice = new Map<string, number>();
  const points: { fetchedAt: Date; priceCents: number }[] = [];

  for (let i = 0; i < rows.length; i++) {
    lastPrice.set(rows[i].shop, rows[i].priceCents);

    // Several shops can have the same time (one run of our job): add the point after the last one.
    const next = rows[i + 1];
    if (next && next.fetchedAt.getTime() === rows[i].fetchedAt.getTime()) continue;

    const lowest = Math.min(...lastPrice.values());
    // Skip points that do not change the line, but keep the last one so the line reaches today.
    const same = points.length > 0 && points[points.length - 1].priceCents === lowest;
    if (same && next) continue;
    points.push({ fetchedAt: rows[i].fetchedAt, priceCents: lowest });
  }
  return points;
}

// Keeps only the points after `from`. The price at `from` is the last one before it.
export function fromDate(points: { fetchedAt: Date; priceCents: number }[], from: Date) {
  const before = points.filter((p) => p.fetchedAt < from);
  const after = points.filter((p) => p.fetchedAt >= from);
  if (before.length > 0) after.unshift({ fetchedAt: from, priceCents: before[before.length - 1].priceCents });
  return after;
}
