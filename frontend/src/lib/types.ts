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
