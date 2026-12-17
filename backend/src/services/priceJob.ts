import { query } from '../db.js';
import { getPrices, type Deal } from './itad.js';
import { alertAction, bestDeal } from './alerts.js';
import { sendPushToUser } from './push.js';
import { sendToUser } from './realtime.js';

const BATCH_SIZE = 100;

function euro(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',') + ' €';
}

// Checks prices for every game that is in at least one wishlist (or only the given ones).
// Games are shared between users, so each game is asked to ITAD once.
export async function checkPrices(gameIds?: number[]) {
  const games = gameIds
    ? await query('SELECT id, itad_id, title FROM games WHERE id = ANY($1)', [gameIds])
    : await query('SELECT id, itad_id, title FROM games WHERE id IN (SELECT game_id FROM wishlist_items)');

  for (let i = 0; i < games.length; i += BATCH_SIZE) {
    const batch = games.slice(i, i + BATCH_SIZE);
    const prices = await getPrices(batch.map((g) => g.itad_id));
    const fetchedAt = new Date();

    for (const game of batch) {
      const deals = prices.get(game.itad_id) ?? [];
      await saveSnapshots(game.id, deals, fetchedAt);
      await updateWishlists(game, deals);
    }
  }
  return games.length;
}

async function saveSnapshots(gameId: number, deals: Deal[], fetchedAt: Date) {
  for (const d of deals) {
    await query(
      `INSERT INTO price_snapshots (game_id, shop, price_cents, regular_cents, cut_pct, url, fetched_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [gameId, d.shop, d.priceCents, d.regularCents, d.cutPct, d.url, fetchedAt],
    );
  }
  await query('UPDATE games SET last_checked_at = $1 WHERE id = $2', [fetchedAt, gameId]);
}

async function updateWishlists(game: { id: number; title: string }, deals: Deal[]) {
  const items = await query(
    'SELECT id, user_id, target_price_cents, shops, notified_at FROM wishlist_items WHERE game_id = $1',
    [game.id],
  );

  for (const item of items) {
    const deal = bestDeal(deals, item.shops);
    if (!deal) continue;

    const action = alertAction(deal.priceCents, item.target_price_cents, item.notified_at !== null);
    if (action === 'notify') {
      await query('UPDATE wishlist_items SET notified_at = now() WHERE id = $1', [item.id]);
      await sendPushToUser(item.user_id, {
        title: `${game.title} a ${euro(deal.priceCents)}`,
        body: `Sotto la tua soglia di ${euro(item.target_price_cents)} su ${deal.shop}`,
        url: deal.url ?? '/',
      });
    } else if (action === 'reset') {
      await query('UPDATE wishlist_items SET notified_at = NULL WHERE id = $1', [item.id]);
    }

    // Live update for users who have the app open.
    sendToUser(item.user_id, {
      type: 'price_update',
      itemId: item.id,
      shop: deal.shop,
      priceCents: deal.priceCents,
      regularCents: deal.regularCents,
      cutPct: deal.cutPct,
      url: deal.url,
      belowTarget: deal.priceCents <= item.target_price_cents,
    });
  }
}
