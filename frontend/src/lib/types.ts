export interface User {
  id: number;
  email: string;
}

export interface WishlistItem {
  id: number;
  gameId: number;
  title: string;
  coverUrl: string | null;
  targetPriceCents: number;
  shops: string[];
  lastCheckedAt: string | null;
  // Best current deal, null until the first price check.
  shop: string | null;
  priceCents: number | null;
  regularCents: number | null;
  cutPct: number | null;
  url: string | null;
}

export interface GameSearchResult {
  itadId: string;
  title: string;
  coverUrl: string | null;
}

export interface PricePoint {
  fetchedAt: string;
  priceCents: number;
}

// Public home page (GET /api/home)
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

// Search from the home page (GET /api/home/search): price is null when no shop sells the game.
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
