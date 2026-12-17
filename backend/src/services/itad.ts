import { config } from '../config.js';

// IsThereAnyDeal API: https://docs.isthereanydeal.com/
// The version is part of each path (e.g. /v2): if ITAD releases a new one, change it here.
const BASE_URL = 'https://api.isthereanydeal.com';
const PATHS = {
  search: '/games/search/v1',
  info: '/games/info/v2',
  prices: '/games/prices/v3',
};

export interface GameSearchResult {
  itadId: string;
  title: string;
  coverUrl: string | null;
}

export interface GameInfo extends GameSearchResult {
  steamAppId: number | null;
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
  return { itadId: g.id, title: g.title, steamAppId, coverUrl: pickCover(g.assets, steamAppId) };
}

// One request for many games at once (ITAD wants the list of ids in the body).
export async function getPrices(itadIds: string[]): Promise<Map<string, Deal[]>> {
  const results = await call(PATHS.prices, { country: config.priceCountry }, itadIds);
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
