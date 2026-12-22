import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { requireAuth } from './middleware/auth.js';
import { checkCsrf } from './middleware/csrf.js';
import { authRouter } from './routes/auth.js';
import { gamesRouter } from './routes/games.js';
import { wishlistRouter } from './routes/wishlist.js';
import { pushRouter } from './routes/push.js';
import { homeRouter } from './routes/home.js';

// Cover images are loaded by the browser straight from these hosts.
const IMAGE_HOSTS = ['https://assets.isthereanydeal.com', 'https://shared.akamai.steamstatic.com'];

export function createApp() {
  const app = express();

  // Content Security Policy: the browser runs only our own scripts, so injected <script> tags are blocked.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', ...IMAGE_HOSTS],
          connectSrc: ["'self'"],
          workerSrc: ["'self'"],
          // Only on HTTPS: on http://localhost it would break every request.
          upgradeInsecureRequests: config.isProduction ? [] : null,
        },
      },
    }),
  );

  // Only our frontend may call the API from another origin (in development Vite runs on another port).
  app.use(cors({ origin: config.frontendOrigin, credentials: true }));
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.use('/api', checkCsrf);
  app.use('/api/auth', authRouter);
  app.use('/api/home', homeRouter);
  app.use('/api/games', requireAuth, gamesRouter);
  app.use('/api/wishlist', requireAuth, wishlistRouter);
  app.use('/api/push', requireAuth, pushRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // In production the backend also serves the built frontend, so everything is on one origin.
  const frontendDist = path.resolve(import.meta.dirname, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(frontendDist, 'index.html')));
  }

  // Express 5 sends errors thrown in async handlers here.
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });

  return app;
}
