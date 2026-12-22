import http from 'node:http';
import cron from 'node-cron';
import { config } from './config.js';
import { createApp } from './app.js';
import { attachWebSocket } from './services/realtime.js';
import { checkPrices } from './services/priceJob.js';
import { getHomeData } from './services/home.js';

const server = http.createServer(createApp());
attachWebSocket(server);

cron.schedule(config.priceCron, async () => {
  try {
    const count = await checkPrices();
    console.log(`price check done for ${count} games`);
  } catch (err) {
    console.error('price check failed', err);
  }
});

server.listen(config.port, () => {
  console.log(`WishDrop API on http://localhost:${config.port}`);
  // Prepare the home page now, so the first visitor does not wait for ~200 ITAD calls.
  if (config.itadApiKey) getHomeData().catch((err) => console.error('home build failed', err.message));
});
