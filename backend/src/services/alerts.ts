import type { Deal } from './itad.js';

// The cheapest deal among the shops the user picked (no shops = every shop).
export function bestDeal(deals: Deal[], shops: string[]): Deal | null {
  const allowed = shops.length === 0 ? deals : deals.filter((d) => shops.includes(d.shop));
  if (allowed.length === 0) return null;
  return allowed.reduce((best, d) => (d.priceCents < best.priceCents ? d : best));
}

export type AlertAction = 'notify' | 'reset' | 'none';

// Notify only when the price goes below the target, not at every check while it stays there.
export function alertAction(priceCents: number, targetCents: number, alreadyNotified: boolean): AlertAction {
  const below = priceCents <= targetCents;
  if (below && !alreadyNotified) return 'notify';
  if (!below && alreadyNotified) return 'reset';
  return 'none';
}
