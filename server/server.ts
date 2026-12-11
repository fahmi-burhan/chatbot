// Titik masuk produksi: `npm start` (pm2 di VPS). Butuh hasil `npm run build` di dist/.
import { serve } from '@hono/node-server';
import { loadConfig } from './config.ts';
import { openDatabase } from './db.ts';
import { createAiClient } from './ai.ts';
import { createApp } from './app.ts';
import { purgeOldSessions } from './chat.ts';

const config = loadConfig();
const db = openDatabase(config.databasePath);
const ai = createAiClient(config.aiBaseUrl, config.aiApiKey);
const app = createApp({ db, ai, config, serveClient: true });

const purge = () => {
  const n = purgeOldSessions(db);
  if (n) console.log(`[retensi] ${n} sesi lama dihapus`);
};
purge();
setInterval(purge, 24 * 3600_000).unref();

const server = serve({ fetch: app.fetch, port: config.port, hostname: '127.0.0.1' }, (info) => {
  console.log(`chatbot berjalan di http://127.0.0.1:${info.port}`);
});

const shutdown = () => {
  server.close();
  db.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
