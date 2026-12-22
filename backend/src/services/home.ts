import { query } from '../db.js';
import { getGameInfo, getMostPopular, getMostWaitlisted, getPrices, searchGames, type Deal, type GameInfo } from './itad.js';
import { bestDeal } from './alerts.js';

// One game on the home page, with its cheapest price right now.
export interface HomeGame {
  itadId: string;
  title: string;
  coverUrl: string | null;
  playersRecent: number | null;
  shop: string;
  priceCents: number;
  regularCents: number;
  cutPct: number;
  url: string | null;
}

export interface HomeSection {
  title: string;
  games: HomeGame[];
}

export interface HomeData {
  featured: HomeGame | null;
  byFame: HomeSection[];
  byGenre: HomeSection[];
  updatedAt: string;
}

// Gameplay categories. A game goes in the first category that matches one of its tags
// (ITAD gives the Steam tags ordered from the most relevant).
const GENRES: { title: string; tags: string[] }[] = [
  { title: 'Sparatutto', tags: ['FPS', 'Shooter', 'Third-Person Shooter', 'Looter Shooter', 'Hero Shooter', 'Tactical'] },
  { title: 'Giochi di ruolo', tags: ['RPG', 'Action RPG', 'JRPG', 'CRPG', 'Party-Based RPG', 'Souls-like'] },
  { title: 'Roguelike', tags: ['Roguelike', 'Roguelite', 'Action Roguelike', 'Deckbuilding', 'Card Game'] },
  { title: 'Strategia e gestione', tags: ['Strategy', 'Turn-Based Strategy', 'RTS', 'Grand Strategy', '4X', 'Colony Sim', 'City Builder', 'Base Building', 'Automation', 'Simulation', 'Management'] },
  { title: 'Sopravvivenza e horror', tags: ['Survival', 'Open World Survival Craft', 'Horror', 'Survival Horror', 'Psychological Horror'] },
  { title: 'Corse e sport', tags: ['Racing', 'Sports', 'Driving', 'Football (Soccer)'] },
  { title: 'Azione e avventura', tags: ['Action', 'Adventure', 'Action-Adventure', 'Hack and Slash', 'Open World', 'Platformer', 'Metroidvania', 'Stealth', 'Story Rich', 'Puzzle'] },
];

const CHART_SIZE = 100; // games taken from each ITAD chart
const SHOWN = 12; // cards per section
const MIN_IN_GENRE = 4; // smaller genres are not shown
const FEATURED_POOL = 20; // the featured game is one of the 20 most played
const HOME_CACHE_MS = 60 * 60 * 1000;
const INCOMPLETE_CACHE_MS = 5 * 60 * 1000; // ITAD stopped us: try again sooner
const DETAILS_MAX_AGE = '1 day';

let homeCache: { until: number; data: HomeData } | null = null;
let lastBuildComplete = true;
let building: Promise<HomeData> | null = null;

interface Details {
  title: string;
  coverUrl: string | null;
  tags: string[];
  playersRecent: number | null;
}

async function saveDetails(info: GameInfo) {
  await query(
    `INSERT INTO games (itad_id, steam_appid, title, cover_url, tags, players_recent, details_updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, now())
     ON CONFLICT (itad_id) DO UPDATE SET title = EXCLUDED.title, cover_url = EXCLUDED.cover_url,
       tags = EXCLUDED.tags, players_recent = EXCLUDED.players_recent, details_updated_at = now()`,
    [info.itadId, info.steamAppId, info.title, info.coverUrl, info.tags, info.playersRecent],
  );
}

// Cover, tags and players of each game. They are saved in the games table and asked again
// to ITAD only once a day. ITAD has a rate limit, so we ask 2 games at a time and stop
// at the first error: the missing games are completed at the next build.
async function detailsFor(ids: string[]) {
  const rows = await query(
    `SELECT itad_id, title, cover_url, tags, players_recent,
            details_updated_at > now() - $2::interval AS fresh
     FROM games WHERE itad_id = ANY($1)`,
    [ids, DETAILS_MAX_AGE],
  );
  const result = new Map<string, Details>();
  for (const r of rows) {
    // Old details are still better than nothing if ITAD does not answer.
    if (r.fresh !== null) {
      result.set(r.itad_id, { title: r.title, coverUrl: r.cover_url, tags: r.tags, playersRecent: r.players_recent });
    }
  }

  const fresh = new Set(rows.filter((r) => r.fresh).map((r) => r.itad_id));
  const queue = ids.filter((id) => !fresh.has(id));
  let stopped = false;
  async function worker() {
    for (let id = queue.shift(); id && !stopped; id = queue.shift()) {
      try {
        const info = await getGameInfo(id);
        await saveDetails(info);
        result.set(id, info);
      } catch (err: any) {
        stopped = true;
        lastBuildComplete = false;
        console.error('home: stopped asking game details,', err.message);
      }
    }
  }
  await Promise.all([worker(), worker()]);
  return result;
}

export function genreOf(tags: string[]): string | null {
  for (const tag of tags) {
    const genre = GENRES.find((g) => g.tags.includes(tag));
    if (genre) return genre.title;
  }
  return null;
}

const byPlayers = (a: HomeGame, b: HomeGame) => (b.playersRecent ?? 0) - (a.playersRecent ?? 0);
const byDiscount = (a: HomeGame, b: HomeGame) => b.cutPct - a.cutPct || byPlayers(a, b);

async function buildHome(): Promise<HomeData> {
  const [popular, waitlisted] = await Promise.all([getMostPopular(CHART_SIZE), getMostWaitlisted(CHART_SIZE)]);
  const ids = [...new Set([...popular, ...waitlisted].map((g) => g.itadId))];

  // ITAD takes at most 100 games per prices request.
  const prices = new Map<string, Deal[]>();
  for (let i = 0; i < ids.length; i += 100) {
    for (const [id, deals] of await getPrices(ids.slice(i, i + 100))) prices.set(id, deals);
  }
  lastBuildComplete = true;
  const infos = await detailsFor(ids);

  const games = new Map<string, HomeGame>();
  const genres = new Map<string, string | null>();
  for (const id of ids) {
    const deal = bestDeal(prices.get(id) ?? [], []);
    const info = infos.get(id);
    // Skip free games and games without a price (not released yet).
    if (!deal || deal.priceCents === 0 || !info) continue;
    games.set(id, {
      itadId: id,
      title: info.title,
      coverUrl: info.coverUrl,
      playersRecent: info.playersRecent,
      shop: deal.shop,
      priceCents: deal.priceCents,
      regularCents: deal.regularCents,
      cutPct: deal.cutPct,
      url: deal.url,
    });
    genres.set(id, genreOf(info.tags));
  }

  const all = [...games.values()];
  const onSale = all.filter((g) => g.cutPct > 0);
  const mostPlayed = [...all].sort(byPlayers);

  // Featured: among the most played games on sale, the one with the biggest discount.
  const featured = mostPlayed.filter((g) => g.cutPct > 0).slice(0, FEATURED_POOL).sort(byDiscount)[0] ?? null;

  const byFame: HomeSection[] = [
    { title: 'Le offerte migliori', games: [...onSale].sort(byDiscount).slice(0, SHOWN) },
    { title: 'I più giocati adesso', games: mostPlayed.slice(0, SHOWN) },
    {
      title: 'I più desiderati',
      games: waitlisted.map((g) => games.get(g.itadId)).filter((g): g is HomeGame => g !== undefined).slice(0, SHOWN),
    },
  ];

  const byGenre = GENRES.map((genre) => ({
    title: genre.title,
    games: mostPlayed.filter((g) => genres.get(g.itadId) === genre.title).slice(0, SHOWN),
  })).filter((s) => s.games.length >= MIN_IN_GENRE);

  return { featured, byFame, byGenre, updatedAt: new Date().toISOString() };
}

// The home is the same for everyone: we build it at most once an hour.
// If many users arrive while it is being built, they all wait for the same build.
export async function getHomeData(): Promise<HomeData> {
  if (homeCache && Date.now() < homeCache.until) return homeCache.data;
  building ??= buildHome()
    .then((data) => {
      homeCache = { until: Date.now() + (lastBuildComplete ? HOME_CACHE_MS : INCOMPLETE_CACHE_MS), data };
      return data;
    })
    .catch((err) => {
      // ITAD not answering: keep showing the last home we built, if there is one.
      if (homeCache) return homeCache.data;
      throw err;
    })
    .finally(() => (building = null));
  return building;
}

// Search from the home page: the games ITAD finds, each with its cheapest price right now.
export interface SearchResult {
  itadId: string;
  title: string;
  coverUrl: string | null;
  shop: string | null;
  priceCents: number | null;
  regularCents: number | null;
  cutPct: number;
  url: string | null;
}

// Same search typed again within 10 minutes: no new ITAD calls.
const searchCache = new Map<string, { at: number; results: SearchResult[] }>();
const SEARCH_CACHE_MS = 10 * 60 * 1000;

export async function searchWithPrices(text: string): Promise<SearchResult[]> {
  const cached = searchCache.get(text);
  if (cached && Date.now() - cached.at < SEARCH_CACHE_MS) return cached.results;

  const games = await searchGames(text);
  const prices = games.length > 0 ? await getPrices(games.map((g) => g.itadId)) : new Map<string, Deal[]>();
  const results = games.map((g) => {
    const deal = bestDeal(prices.get(g.itadId) ?? [], []);
    return {
      ...g,
      shop: deal?.shop ?? null,
      priceCents: deal?.priceCents ?? null,
      regularCents: deal?.regularCents ?? null,
      cutPct: deal?.cutPct ?? 0,
      url: deal?.url ?? null,
    };
  });
  searchCache.set(text, { at: Date.now(), results });
  return results;
}
