// Pengembangan: satu port. /api ditangani Hono, selainnya oleh Vite (HMR).
import http from 'node:http';
import { getRequestListener } from '@hono/node-server';
import { createServer as createVite } from 'vite';
import { loadConfig } from './config.ts';
import { openDatabase } from './db.ts';
import { createAiClient } from './ai.ts';
import { createApp } from './app.ts';

const config = loadConfig();
const db = openDatabase(config.databasePath);
const app = createApp({ db, ai: createAiClient(config.aiBaseUrl, config.aiApiKey), config });
const api = getRequestListener(app.fetch);

const server = http.createServer();
const vite = await createVite({ server: { middlewareMode: true, hmr: { server } }, appType: 'spa' });
server.on('request', (req, res) => {
  if (req.url?.startsWith('/api/')) return api(req, res);
  vite.middlewares(req, res);
});
server.listen(config.port, () => console.log(`dev: http://localhost:${config.port}`));
