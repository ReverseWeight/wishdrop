import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No real calls to IsThereAnyDeal during tests.
vi.mock('../src/services/itad.js', () => ({
  searchGames: async () => [{ itadId: 'game-1', title: 'Test Game', coverUrl: null }],
  getGameInfo: async (id: string) => ({
    itadId: id,
    title: id === 'game-1' ? 'Test Game' : 'Free Game',
    steamAppId: 10,
    coverUrl: null,
    tags: ['Indie', 'RPG'],
    playersRecent: 5000,
  }),
  getPrices: async () =>
    new Map([
      [
        'game-1',
        [
          { shop: 'Steam', priceCents: 999, regularCents: 1999, cutPct: 50, url: 'https://example.com' },
          { shop: 'GOG', priceCents: 1899, regularCents: 1899, cutPct: 0, url: 'https://example.com' },
        ],
      ],
      ['game-free', [{ shop: 'Steam', priceCents: 0, regularCents: 0, cutPct: 0, url: null }]],
    ]),
  getMostPopular: async () => [
    { itadId: 'game-1', title: 'Test Game', coverUrl: null },
    { itadId: 'game-free', title: 'Free Game', coverUrl: null },
  ],
  getMostWaitlisted: async () => [{ itadId: 'game-1', title: 'Test Game', coverUrl: null }],
  // Full price 60 days ago on both shops, then a sale on Steam 10 days ago.
  getPriceHistory: async () => [
    { shop: 'Steam', priceCents: 1999, regularCents: 1999, cutPct: 0, changedAt: new Date(Date.now() - 60 * 86400000) },
    { shop: 'GOG', priceCents: 1899, regularCents: 1899, cutPct: 0, changedAt: new Date(Date.now() - 60 * 86400000) },
    { shop: 'Steam', priceCents: 999, regularCents: 1999, cutPct: 50, changedAt: new Date(Date.now() - 10 * 86400000) },
  ],
}));

const { pool } = await import('../src/db.js');
const { createApp } = await import('../src/app.js');

const app = createApp();

// A logged-out browser: keeps cookies between requests and sends the CSRF header.
async function newBrowser() {
  const agent = request.agent(app);
  const res = await agent.get('/api/auth/csrf');
  return { agent, csrf: res.body.csrfToken as string };
}

beforeAll(async () => {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  const dir = path.resolve(import.meta.dirname, '../db/migrations');
  for (const file of fs.readdirSync(dir).sort()) {
    await pool.query(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
});

afterAll(async () => {
  await pool.end();
});

describe('auth', () => {
  it('registers, reads /me and logs out', async () => {
    const { agent, csrf } = await newBrowser();
    const reg = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'Mario@Example.com', password: 'password123' });
    expect(reg.status).toBe(201);
    expect(reg.headers['set-cookie'].join(';')).toContain('HttpOnly');

    const me = await agent.get('/api/auth/me');
    expect(me.body.email).toBe('mario@example.com');

    await agent.post('/api/auth/logout').set('X-CSRF-Token', csrf).expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('never stores the plain password', async () => {
    const { rows } = await pool.query("SELECT password_hash FROM users WHERE email = 'mario@example.com'");
    expect(rows[0].password_hash).toMatch(/^\$argon2id\$/);
  });

  it('rejects a wrong password and a duplicate email', async () => {
    const { agent, csrf } = await newBrowser();
    await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'mario@example.com', password: 'wrong-password' })
      .expect(401);
    await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'mario@example.com', password: 'password123' })
      .expect(409);
  });

  it('blocks a POST without the CSRF header', async () => {
    const { agent } = await newBrowser();
    await agent.post('/api/auth/login').send({ email: 'mario@example.com', password: 'password123' }).expect(403);
  });

  it('rotates the refresh token', async () => {
    const { agent, csrf } = await newBrowser();
    const login = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'mario@example.com', password: 'password123' });
    const oldRefresh = login.headers['set-cookie'].find((c: string) => c.startsWith('refresh_token'));

    await agent.post('/api/auth/refresh').set('X-CSRF-Token', csrf).expect(204);
    // The old token was revoked, so reusing it fails.
    await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [oldRefresh, `csrf_token=${csrf}`])
      .set('X-CSRF-Token', csrf)
      .expect(401);
  });
});

describe('wishlist', () => {
  it('adds a game, checks its price and updates the target', async () => {
    const { agent, csrf } = await newBrowser();
    await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'luigi@example.com', password: 'password123' })
      .expect(201);

    const added = await agent
      .post('/api/wishlist')
      .set('X-CSRF-Token', csrf)
      .send({ itadId: 'game-1', targetPriceCents: 1500 });
    expect(added.status).toBe(201);
    expect(added.body.priceCents).toBe(999);

    // The price was already under the target, so the item is marked as notified.
    const { rows } = await pool.query('SELECT notified_at FROM wishlist_items WHERE id = $1', [added.body.id]);
    expect(rows[0].notified_at).not.toBeNull();

    await agent
      .post('/api/wishlist')
      .set('X-CSRF-Token', csrf)
      .send({ itadId: 'game-1', targetPriceCents: 1500 })
      .expect(409);

    const updated = await agent
      .patch(`/api/wishlist/${added.body.id}`)
      .set('X-CSRF-Token', csrf)
      .send({ targetPriceCents: 800 });
    expect(updated.body.targetPriceCents).toBe(800);

    // ITAD history (two points) plus the first check of our job (same price, it closes the line today).
    const history = await agent.get(`/api/games/${added.body.gameId}/prices`);
    expect(history.body.map((p: any) => p.priceCents)).toEqual([1899, 999, 999]);

    // Only GOG: no sale, the line stays at 18,99 €.
    const gog = await agent.get(`/api/games/${added.body.gameId}/prices?shops=GOG`);
    expect(gog.body.map((p: any) => p.priceCents)).toEqual([1899, 1899]);
  });

  it('hides other users items', async () => {
    const { agent, csrf } = await newBrowser();
    await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'peach@example.com', password: 'password123' })
      .expect(201);
    const list = await agent.get('/api/wishlist');
    expect(list.body).toEqual([]);
    await agent.delete('/api/wishlist/1').set('X-CSRF-Token', csrf).expect(404);
  });

  it('rejects invalid input', async () => {
    const { agent, csrf } = await newBrowser();
    await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'peach@example.com', password: 'password123' })
      .expect(200);
    await agent
      .post('/api/wishlist')
      .set('X-CSRF-Token', csrf)
      .send({ itadId: 'game-1', targetPriceCents: -5 })
      .expect(400);
  });
});

describe('home', () => {
  it('is public and skips free games', async () => {
    const res = await request(app).get('/api/home');
    expect(res.status).toBe(200);
    expect(res.body.featured.title).toBe('Test Game');

    const titles = res.body.byFame.flatMap((s: any) => s.games.map((g: any) => g.title));
    expect(titles).toContain('Test Game');
    expect(titles).not.toContain('Free Game');

    // Details are saved, so the next build does not ask ITAD again.
    const { rows } = await pool.query("SELECT tags FROM games WHERE itad_id = 'game-1'");
    expect(rows[0].tags).toEqual(['Indie', 'RPG']);
  });
});

describe('home search', () => {
  it('is public and returns the best price', async () => {
    const res = await request(app).get('/api/home/search?q=test');
    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ title: 'Test Game', priceCents: 999, shop: 'Steam' });
  });

  it('rejects a too short search', async () => {
    await request(app).get('/api/home/search?q=a').expect(400);
  });
});
