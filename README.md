# WishDrop

Video game wishlist with price-drop alerts. Add the games you want, set the price you are willing to pay, and get a push notification when a store sells it for less.

Exam project for *Applicazioni Web e Mobile* (UNICAM, A.Y. 2025/26).

## Features

- Sign up and log in (argon2id password hashing, JWT in HttpOnly cookies, refresh token rotation)
- Search games and add them to the wishlist with a target price and the stores to watch
- Scheduled price check (every 6 hours) using the [IsThereAnyDeal API](https://docs.isthereanydeal.com/)
- Web Push notification when a price goes below the target
- Live price updates over WebSocket while the app is open
- Price history chart
- Installable PWA, opens offline with the last known wishlist

## Stack

| Part | Technology |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, Vite, vite-plugin-pwa (Workbox), Recharts |
| Backend | Node.js 22, Express 5, TypeScript, ws, node-cron, web-push, zod |
| Database | PostgreSQL 16 (plain SQL with `pg`, parameterized queries) |

```
backend/   REST API, WebSocket, price job
  db/migrations/   SQL schema
  src/routes/      auth, games, wishlist, push
  src/services/    ITAD client, price job, alerts, push, realtime
  test/            Vitest + Supertest
frontend/  PWA (React)
  src/sw.ts        service worker: offline cache + push
```

## Run it locally

Requirements: Node.js 22, Docker (or a local PostgreSQL).

```bash
npm install
docker compose up -d                  # PostgreSQL on port 5432
cp backend/.env.example backend/.env  # then fill in the values
npm run vapid --workspace backend     # prints the VAPID keys for .env
npm run migrate --workspace backend
npm run dev                           # API on :3000, app on http://localhost:5173
```

You need a free IsThereAnyDeal API key: register an app at https://isthereanydeal.com/apps/my/ and put the key in `ITAD_API_KEY`.

Production build: `npm run build && npm start` (the backend also serves the built frontend on port 3000). Service workers and push notifications need HTTPS outside `localhost`.

## Tests

The tests need a PostgreSQL database called `wishdrop_test` (or set `TEST_DATABASE_URL`). The ITAD API is mocked.

```bash
npm test
```

## Security

| Threat | Defence |
| --- | --- |
| Stolen database | Passwords hashed with argon2id (random salt); refresh tokens stored as SHA-256 hashes |
| Brute force | Rate limit on login (10 attempts per 15 minutes per IP) |
| XSS | React escaping, strict Content Security Policy (helmet), tokens in HttpOnly cookies |
| CSRF | SameSite=Lax cookies + double submit token in the `X-CSRF-Token` header |
| CORS | Only the frontend origin is allowed |
| SQL injection | Parameterized queries only |
| Bad input | zod validation on every body |
| WebSocket hijacking | Origin and session cookie checked on upgrade |
