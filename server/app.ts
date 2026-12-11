import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { serveStatic } from '@hono/node-server/serve-static';
import type { DB } from './db.ts';
import type { AiClient } from './ai.ts';
import { ROOT, type Config } from './config.ts';
import { BOT_NAME, ChatRefusal, getSession, handleMessage, precheck, sessionView, type ChatEvent } from './chat.ts';
import { getSettings } from './settings.ts';
import { adminRoutes } from './admin.ts';
import { clientIp, PinGuard, RateLimiter, SECURITY_HEADERS } from './security.ts';
import { fail } from './http.ts';

export interface AppDeps {
  db: DB;
  ai: AiClient;
  config: Config;
  /** Sajikan hasil build client dari dist/ (produksi). */
  serveClient?: boolean;
}

export function createApp({ db, ai, config, serveClient = false }: AppDeps) {
  const app = new Hono();
  const limiter = new RateLimiter();
  const pinGuard = new PinGuard();

  app.use('*', async (c, next) => {
    await next();
    if (config.production) for (const [k, v] of Object.entries(SECURITY_HEADERS)) c.header(k, v);
  });

  // Tolak permintaan pengubah data dari situs lain.
  app.use('/api/*', async (c, next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      const origin = c.req.header('origin');
      if (origin) {
        let host = '';
        try {
          host = new URL(origin).host;
        } catch {
          /* origin rusak */
        }
        if (host !== c.req.header('host')) return fail(c, 403, 'BAD_ORIGIN', 'Permintaan ditolak.');
      }
    }
    await next();
  });

  app.get('/api/health', (c) => c.json({ success: true, message: 'ok' }));

  // ---------- chat pengunjung ----------
  app.get('/api/chat/config', (c) => {
    const s = getSettings(db);
    return c.json({ success: true, message: 'OK', data: { botName: BOT_NAME, greeting: s.greeting, maxMessageChars: s.maxMessageChars } });
  });

  app.get('/api/chat/sessions/:id', (c) => {
    const s = getSession(db, c.req.param('id'));
    if (!s) return fail(c, 404, 'SESSION_NOT_FOUND', 'Sesi tidak ditemukan.');
    return c.json({ success: true, message: 'OK', data: sessionView(db, s) });
  });

  app.post('/api/chat/messages', async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { sessionId?: unknown; text?: unknown };
    const text = typeof body.text === 'string' ? body.text : '';
    const sessionId = typeof body.sessionId === 'string' && body.sessionId ? body.sessionId : null;
    const ip = clientIp(c);

    let pre;
    try {
      pre = precheck(db, sessionId, text);
    } catch (e) {
      if (e instanceof ChatRefusal) return fail(c, e.status as 404 | 409 | 422, e.code, e.message);
      throw e;
    }
    if (!limiter.allow(`chat:${ip}`, pre.settings.ratePerMinute, 60_000)) {
      return fail(c, 429, 'RATE_LIMITED', 'Terlalu banyak pesan. Tunggu sebentar lalu coba lagi.');
    }

    const res = streamSSE(c, async (stream) => {
      const emit = (e: ChatEvent) => {
        void stream.writeSSE({ event: e.type, data: JSON.stringify(e) });
      };
      try {
        await handleMessage({ db, ai }, { session: pre.session, settings: pre.settings, text, ip }, emit);
      } catch (err) {
        console.error('[chat]', err);
        emit({ type: 'error', message: 'Terjadi kesalahan. Silakan coba lagi.' });
      }
      await stream.writeSSE({ event: 'done', data: '{}' });
    });
    // no-transform: reverse proxy (Caddy encode) tidak mengompres SSE, agar teks mengalir tanpa ditahan.
    res.headers.set('Cache-Control', 'no-cache, no-transform');
    return res;
  });

  // ---------- admin ----------
  app.route('/api/admin', adminRoutes({ db, ai, config, pinGuard }));

  app.all('/api/*', (c) => fail(c, 404, 'NOT_FOUND', 'Tidak ditemukan.'));

  // ---------- client hasil build ----------
  if (serveClient) {
    const dist = path.join(ROOT, 'dist');
    const indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    app.use('/assets/*', serveStatic({ root: path.relative(process.cwd(), dist) || '.' }));
    app.use('/favicon.svg', serveStatic({ root: path.relative(process.cwd(), dist) || '.' }));
    app.get('*', (c) => c.html(indexHtml));
  }

  return app;
}
