import { describe, expect, it } from 'vitest';
import { alertAction, bestDeal } from '../src/services/alerts.js';

const deals = [
  { shop: 'Steam', priceCents: 1999, regularCents: 3999, cutPct: 50, url: null },
  { shop: 'GOG', priceCents: 1799, regularCents: 3999, cutPct: 55, url: null },
];

describe('bestDeal', () => {
  it('picks the cheapest shop', () => {
    expect(bestDeal(deals, [])?.shop).toBe('GOG');
  });

  it('only looks at the chosen shops', () => {
    expect(bestDeal(deals, ['Steam'])?.shop).toBe('Steam');
    expect(bestDeal(deals, ['Epic Game Store'])).toBeNull();
  });
});

describe('alertAction', () => {
  it('notifies the first time the price is under the target', () => {
    expect(alertAction(1500, 2000, false)).toBe('notify');
  });

  it('does not notify twice for the same drop', () => {
    expect(alertAction(1500, 2000, true)).toBe('none');
  });

  it('resets when the price goes back up', () => {
    expect(alertAction(2500, 2000, true)).toBe('reset');
  });
});
