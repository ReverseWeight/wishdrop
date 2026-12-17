CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ
);

CREATE TABLE games (
  id              SERIAL PRIMARY KEY,
  itad_id         TEXT NOT NULL UNIQUE,
  steam_appid     INTEGER,
  title           TEXT NOT NULL,
  cover_url       TEXT,
  last_checked_at TIMESTAMPTZ
);

CREATE TABLE wishlist_items (
  id                 SERIAL PRIMARY KEY,
  user_id            INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id            INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  target_price_cents INTEGER NOT NULL CHECK (target_price_cents > 0),
  shops              TEXT[] NOT NULL DEFAULT '{}',
  notified_at        TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, game_id)
);

CREATE TABLE price_snapshots (
  id            SERIAL PRIMARY KEY,
  game_id       INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  shop          TEXT NOT NULL,
  price_cents   INTEGER NOT NULL,
  regular_cents INTEGER NOT NULL,
  cut_pct       INTEGER NOT NULL DEFAULT 0,
  url           TEXT,
  fetched_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX price_snapshots_game_time ON price_snapshots (game_id, fetched_at);

CREATE TABLE push_subscriptions (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
