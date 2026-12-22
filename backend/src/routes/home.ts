import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { getHomeData, searchWithPrices } from '../services/home.js';

// Public routes: the home page and its search work without logging in.
export const homeRouter = Router();

homeRouter.use((_req, res, next) => {
  if (!config.itadApiKey) {
    res.status(503).json({ error: 'ITAD_API_KEY is not set on the server' });
    return;
  }
  next();
});

homeRouter.get('/', async (_req, res) => {
  try {
    res.json(await getHomeData());
  } catch (err: any) {
    console.error('home build failed', err.message);
    res.status(502).json({ error: 'IsThereAnyDeal is not answering' });
  }
});

// Anyone can search, so we limit it per IP: our ITAD key has a limit too.
const searchLimiter = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

homeRouter.get('/search', searchLimiter, async (req, res) => {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  if (q.length < 2 || q.length > 100) {
    res.status(400).json({ error: 'Search must be between 2 and 100 characters' });
    return;
  }
  try {
    res.json(await searchWithPrices(q));
  } catch (err: any) {
    console.error('search failed', err.message);
    res.status(502).json({ error: 'IsThereAnyDeal is not answering' });
  }
});
