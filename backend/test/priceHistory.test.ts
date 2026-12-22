import { describe, expect, it } from 'vitest';
import { fromDate, lowestPriceOverTime } from '../src/services/priceHistory.js';

const day = (n: number) => new Date(2026, 11, n);

describe('lowestPriceOverTime', () => {
  it('keeps the price of a shop until it changes', () => {
    const points = lowestPriceOverTime([
      { fetchedAt: day(1), shop: 'Steam', priceCents: 2000 },
      { fetchedAt: day(1), shop: 'GOG', priceCents: 1800 },
      { fetchedAt: day(5), shop: 'Steam', priceCents: 1000 },
      { fetchedAt: day(9), shop: 'Steam', priceCents: 2000 },
    ]);
    // GOG stays at 18 € the whole time, so after the Steam sale the lowest is GOG again.
    expect(points).toEqual([
      { fetchedAt: day(1), priceCents: 1800 },
      { fetchedAt: day(5), priceCents: 1000 },
      { fetchedAt: day(9), priceCents: 1800 },
    ]);
  });

  it('skips points that do not change the line but keeps the last one', () => {
    const points = lowestPriceOverTime([
      { fetchedAt: day(1), shop: 'Steam', priceCents: 1000 },
      { fetchedAt: day(2), shop: 'GOG', priceCents: 1500 },
      { fetchedAt: day(3), shop: 'Steam', priceCents: 1000 },
    ]);
    expect(points).toEqual([
      { fetchedAt: day(1), priceCents: 1000 },
      { fetchedAt: day(3), priceCents: 1000 },
    ]);
  });
});

describe('fromDate', () => {
  it('starts the period with the price it had before', () => {
    const points = [
      { fetchedAt: day(1), priceCents: 2000 },
      { fetchedAt: day(10), priceCents: 1000 },
    ];
    expect(fromDate(points, day(5))).toEqual([
      { fetchedAt: day(5), priceCents: 2000 },
      { fetchedAt: day(10), priceCents: 1000 },
    ]);
  });
});

describe('genreOf', () => {
  it('uses the first tag that belongs to a genre', async () => {
    const { genreOf } = await import('../src/services/home.js');
    expect(genreOf(['Colony Sim', 'Survival'])).toBe('Strategia e gestione');
    expect(genreOf(['Indie', 'Action Roguelike'])).toBe('Roguelike');
    expect(genreOf(['Indie'])).toBeNull();
  });
});
