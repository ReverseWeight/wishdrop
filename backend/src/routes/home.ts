import { Router } from 'express';
import { config } from '../config.js';
import { getHomeData } from '../services/home.js';

// Public route: the home page is visible without logging in.
export const homeRouter = Router();

homeRouter.get('/', async (_req, res) => {
  if (!config.itadApiKey) {
    res.status(503).json({ error: 'ITAD_API_KEY is not set on the server' });
    return;
  }
  try {
    res.json(await getHomeData());
  } catch (err: any) {
    console.error('home build failed', err.message);
    res.status(502).json({ error: 'IsThereAnyDeal is not answering' });
  }
});
