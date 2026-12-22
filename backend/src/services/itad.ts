import { config } from '../config.js';

// IsThereAnyDeal API: https://docs.isthereanydeal.com/
// The version is part of each path (e.g. /v2): if ITAD releases a new one, change it here.
const BASE_URL = 'https://api.isthereanydeal.com';
const PATHS = {
  search: '/games/search/v1',
  info: '/games/info/v2',
  prices: '/games/prices/v3',
  history: '/games/history/v2',
  mostPopular: '/stats/most-popular/v1',
  mostWaitlisted: '/stats/most-waitlisted/v1',
};

export interface GameSearchResult {
  itadId: string;
  title: string;
  coverUrl: string | null;
}

export interface GameInfo extends GameSearchResult {
  steamAppId: number | null;
  tags: string[]; // gameplay tags from Steam, most relevant first
  playersRecent: number | null;
}

export interface Deal {
  shop: string;
  priceCents: number;
  regularCents: number;
  cutPct: number;
  url: string | null;
}

function buildUrl(path: string, params: Record<string, string>) {
  const url = new URL(path, BASE_URL);
  url.search = new URLSearchParams({ ...params, key: config.itadApiKey }).toString();
  return url;
}

async function call(path: string, params: Record<string, string>, body?: unknown) {
  if (!config.itadApiKey) throw new Error('ITAD_API_KEY is not set');

  const response = await fetch(buildUrl(path, params), {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    throw new Error(`ITAD ${path} answered ${response.status}`);
  }
  return response.json();
}

// ITAD gives several image sizes; we prefer a wide banner for the cards.
function pickCover(assets: any, steamAppId?: number | null): string | null {
  const fromItad = assets?.banner600 ?? assets?.banner400 ?? assets?.boxart ?? null;
  if (fromItad) return fromItad;
  if (steamAppId) return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamAppId}/header.jpg`;
  return null;
}

export async function searchGames(title: string): Promise<GameSearchResult[]> {
  const results = await call(PATHS.search, { title, results: '10' });
  return results
    .filter((g: any) => g.type === 'game')
    .map((g: any) => ({ itadId: g.id, title: g.title, coverUrl: pickCover(g.assets) }));
}

export async function getGameInfo(itadId: string): Promise<GameInfo> {
  const g = await call(PATHS.info, { id: itadId });
  const steamAppId = g.appid ?? null;
  return {
    itadId: g.id,
    title: g.title,
    steamAppId,
    coverUrl: pickCover(g.assets, steamAppId),
    tags: g.tags ?? [],
    playersRecent: g.players?.recent ?? null,
  };
}

// ITAD charts: games most users own (popular) and most users are waiting for (waitlisted).
// Only real games: no DLC, software or adult games.
async function chart(path: string, limit: number): Promise<GameSearchResult[]> {
  // offset=0 is needed: without it ITAD starts from the 21st game.
  const results = await call(path, { offset: '0', limit: String(limit) });
  return results
    .filter((g: any) => g.type === 'game' && !g.mature)
    .map((g: any) => ({ itadId: g.id, title: g.title, coverUrl: null }));
}

export const getMostPopular = (limit: number) => chart(PATHS.mostPopular, limit);
export const getMostWaitlisted = (limit: number) => chart(PATHS.mostWaitlisted, limit);

// One request for many games at once (ITAD wants the list of ids in the body).
// nondeals=true also returns shops at full price, otherwise the end of a sale would be missing.
export async function getPrices(itadIds: string[]): Promise<Map<string, Deal[]>> {
  const results = await call(PATHS.prices, { country: config.priceCountry, nondeals: 'true' }, itadIds);
  const byGame = new Map<string, Deal[]>();
  for (const game of results) {
    byGame.set(
      game.id,
      game.deals.map((d: any) => ({
        shop: d.shop.name,
        priceCents: d.price.amountInt,
        regularCents: d.regular.amountInt,
        cutPct: d.cut ?? 0,
        url: d.url ?? null,
      })),
    );
  }
  return byGame;
}

export interface PriceChange {
  shop: string;
  priceCents: number;
  regularCents: number;
  cutPct: number;
  changedAt: Date;
}

// Every price change of a game since the given date, one entry per shop and change.
// ITAD also returns the price each shop had at the start of the period.
export async function getPriceHistory(itadId: string, since: Date): Promise<PriceChange[]> {
  const results = await call(PATHS.history, {
    id: itadId,
    country: config.priceCountry,
    since: since.toISOString().slice(0, 19) + 'Z', // ITAD does not accept milliseconds
  });
  return results.map((h: any) => ({
    shop: h.shop.name,
    priceCents: h.deal.price.amountInt,
    regularCents: h.deal.regular.amountInt,
    cutPct: h.deal.cut ?? 0,
    changedAt: new Date(h.timestamp),
  }));
}
