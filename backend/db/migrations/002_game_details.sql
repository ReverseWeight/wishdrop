-- Details used by the home page. Saved here so we do not ask ITAD again at every restart.
ALTER TABLE games ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE games ADD COLUMN players_recent INTEGER;
ALTER TABLE games ADD COLUMN details_updated_at TIMESTAMPTZ;
