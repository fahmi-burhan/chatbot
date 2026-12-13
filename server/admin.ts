import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { DB } from './db.ts';
import type { AiClient } from './ai.ts';
import type { Config } from './config.ts';
import { getSettings, saveSettings, settingsSchema } from './settings.ts';
import { addDocument, deleteDocument, DocumentError, getDocument, listDocuments, MAX_UPLOAD_BYTES } from './documents.ts';
import { getSession, sessionMessages, NO_COMPANY } from './chat.ts';
import {
  ADMIN_COOKIE,
  clientIp,
  createAdminSession,
  deleteAdminSession,
  PinGuard,
  pinMatches,
  validAdminSession,
} from './security.ts';
import { fail } from './http.ts';

const WIB_OFFSET = '+7 hours';

export function adminRoutes(deps: { db: DB; ai: AiClient; config: Config; pinGuard: PinGuard }) {
  const { db, ai, config, pinGuard } = deps;
  const app = new Hono();

  // ---------- masuk / keluar ----------
  app.post('/login', async (c) => {
    const ip = clientIp(c);
    const wait = pinGuard.lockedFor(ip);
    if (wait > 0) {
      const minutes = Math.ceil(wait / 60_000);
      return fail(c, 429, 'PIN_LOCKED', `Terlalu banyak PIN salah. Coba lagi dalam ${minutes} menit.`);
    }
    const body = (await c.req.json().catch(() => ({}))) as { pin?: unknown };
    const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
    if (!/^\d{6}$/.test(pin)) return fail(c, 422, 'VALIDATION', 'PIN harus 6 angka.', { pin: 'PIN harus 6 angka.' });
    if (!pinMatches(pin, config.adminPin)) {
      pinGuard.fail(ip);
      const locked = pinGuard.lockedFor(ip) > 0;
      return fail(c, 401, 'PIN_WRONG', locked ? 'PIN salah. Masuk dikunci 15 menit.' : 'PIN salah.');
    }
    pinGuard.succeed(ip);
    const { token, expires } = createAdminSession(db);
    setCookie(c, ADMIN_COOKIE, token, { httpOnly: true, sameSite: 'Strict', secure: config.production, path: '/', expires });
    return c.json({ success: true, message: 'Berhasil masuk.' });
  });

  app.post('/logout', (c) => {
    deleteAdminSession(db, getCookie(c, ADMIN_COOKIE));
    deleteCookie(c, ADMIN_COOKIE, { path: '/' });
    return c.json({ success: true, message: 'Berhasil keluar.' });
  });

  // Semua rute di bawah ini wajib sesi admin.
  app.use('*', async (c, next) => {
    if (!validAdminSession(db, getCookie(c, ADMIN_COOKIE))) return fail(c, 401, 'UNAUTHENTICATED', 'Silakan masuk terlebih dahulu.');
    await next();
  });

  app.get('/me', (c) => c.json({ success: true, message: 'OK' }));

  // ---------- dashboard ----------
  app.get('/stats', (c) => {
    const days = [1, 14, 30].includes(Number(c.req.query('days'))) ? Number(c.req.query('days')) : 14;
    // Rentang dihitung per hari kalender WIB.
    const sinceDay = db.prepare(`SELECT date('now', '${WIB_OFFSET}', ?)`).pluck().get(`-${days - 1} days`) as string;
    const inRange = `date(created_at, '${WIB_OFFSET}') >= ?`;
    const sessions = db.prepare(`SELECT COUNT(*) FROM chat_sessions WHERE ${inRange}`).pluck().get(sinceDay) as number;
    const profiled = db.prepare(`SELECT COUNT(*) FROM chat_sessions WHERE ${inRange} AND status != 'profiling'`).pluck().get(sinceDay) as number;
    const locked = db.prepare(`SELECT COUNT(*) FROM chat_sessions WHERE ${inRange} AND status = 'locked'`).pluck().get(sinceDay) as number;
    const tok = db.prepare(`SELECT COALESCE(SUM(tokens_in),0) AS i, COALESCE(SUM(tokens_out),0) AS o FROM messages WHERE ${inRange}`).get(sinceDay) as {
      i: number;
      o: number;
    };
    const perDayRows = db
      .prepare(`SELECT date(created_at, '${WIB_OFFSET}') AS d, COUNT(*) AS n FROM chat_sessions WHERE ${inRange} GROUP BY d`)
      .all(sinceDay) as { d: string; n: number }[];
    const map = new Map(perDayRows.map((r) => [r.d, r.n]));
    const perDay: { date: string; count: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = db.prepare('SELECT date(?, ?)').pluck().get(sinceDay, `+${i} days`) as string;
      perDay.push({ date: d, count: map.get(d) ?? 0 });
    }
    const recentUnanswered = db
      .prepare(
        `SELECT m.id, m.content, m.created_at AS createdAt, m.session_id AS sessionId, s.name FROM messages m JOIN chat_sessions s ON s.id = m.session_id
         WHERE m.role = 'user' AND m.out_of_scope = 1 ORDER BY m.id DESC LIMIT 5`,
      )
      .all();
    return c.json({
      success: true,
      message: 'OK',
      data: { days, sessions, profiled, locked, tokensIn: tok.i, tokensOut: tok.o, perDay, recentUnanswered },
    });
  });

  // ---------- dokumen ----------
  app.get('/documents', (c) => {
    const docs = listDocuments(db);
    return c.json({ success: true, message: 'OK', data: { documents: docs, totalTokens: docs.reduce((a, d) => a + d.tokenEstimate, 0) } });
  });

  app.get('/documents/:id', (c) => {
    const doc = getDocument(db, Number(c.req.param('id')));
    if (!doc) return fail(c, 404, 'NOT_FOUND', 'Dokumen tidak ditemukan.');
    return c.json({ success: true, message: 'OK', data: doc });
  });

  app.post('/documents', async (c) => {
    const len = Number(c.req.header('content-length') ?? 0);
    if (len > MAX_UPLOAD_BYTES + 64 * 1024) return fail(c, 413, 'TOO_LARGE', 'Berkas terlalu besar (maksimal 2 MB).');
    const form = await c.req.parseBody().catch(() => null);
    const file = form?.file;
    if (!(file instanceof File)) return fail(c, 422, 'VALIDATION', 'Pilih berkas terlebih dahulu.');
    try {
      const doc = await addDocument(db, file.name, Buffer.from(await file.arrayBuffer()));
      return c.json({ success: true, message: `Dokumen "${doc.name}" ditambahkan.`, data: { id: doc.id } }, 201);
    } catch (e) {
      if (e instanceof DocumentError) return fail(c, 422, e.code, e.message);
      throw e;
    }
  });

  app.delete('/documents/:id', (c) => {
    if (!deleteDocument(db, Number(c.req.param('id')))) return fail(c, 404, 'NOT_FOUND', 'Dokumen tidak ditemukan.');
    return c.json({ success: true, message: 'Dokumen dihapus.' });
  });

  // ---------- pengunjung ----------
  const sessionListSql = `SELECT s.id, s.name, s.company, s.city, s.status, s.created_at AS createdAt, s.updated_at AS updatedAt,
      (SELECT COUNT(*) FROM messages m WHERE m.session_id = s.id AND m.role = 'user') AS messageCount
    FROM chat_sessions s`;

  function querySessions(q: string, status: string) {
    const where: string[] = [];
    const args: unknown[] = [];
    if (q) {
      where.push("(s.name LIKE ? ESCAPE '\\' OR s.company LIKE ? ESCAPE '\\' OR s.city LIKE ? ESCAPE '\\')");
      const like = `%${q.replace(/[\\%_]/g, (m) => '\\' + m)}%`;
      args.push(like, like, like);
    }
    if (['profiling', 'active', 'locked'].includes(status)) {
      where.push('s.status = ?');
      args.push(status);
    }
    const sql = `${sessionListSql} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY s.created_at DESC LIMIT 500`;
    return db.prepare(sql).all(...args) as any[];
  }

  app.get('/sessions', (c) => {
    const rows = querySessions((c.req.query('q') ?? '').trim(), c.req.query('status') ?? '');
    return c.json({ success: true, message: 'OK', data: rows });
  });

  app.get('/sessions.csv', (c) => {
    const rows = querySessions((c.req.query('q') ?? '').trim(), c.req.query('status') ?? '');
    const label: Record<string, string> = { profiling: 'Perkenalan', active: 'Aktif', locked: 'Terkunci' };
    const cell = (v: unknown) => {
      let s = v == null ? '' : String(v);
      if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah formula di Excel
      return `"${s.replace(/"/g, '""')}"`;
    };
    const fmt = (iso: string) => {
      const d = new Date(new Date(iso).getTime() + 7 * 3600_000);
      return d.toISOString().slice(0, 16).replace('T', ' ');
    };
    const lines = [
      ['Nama', 'Perusahaan', 'Domisili', 'Mulai (WIB)', 'Pesan', 'Status'].map(cell).join(','),
      ...rows.map((r) =>
        [r.name, r.status === 'profiling' ? '' : (r.company ?? NO_COMPANY), r.city, fmt(r.createdAt), r.messageCount, label[r.status]].map(cell).join(','),
      ),
    ];
    c.header('Content-Type', 'text/csv; charset=utf-8');
    c.header('Content-Disposition', `attachment; filename="pengunjung-${new Date().toISOString().slice(0, 10)}.csv"`);
    return c.body('﻿' + lines.join('\r\n'));
  });

  app.get('/sessions/:id', (c) => {
    const s = getSession(db, c.req.param('id'));
    if (!s) return fail(c, 404, 'NOT_FOUND', 'Sesi tidak ditemukan.');
    return c.json({
      success: true,
      message: 'OK',
      data: { id: s.id, name: s.name, company: s.company, city: s.city, status: s.status, createdAt: s.created_at, messages: sessionMessages(db, s.id) },
    });
  });

  // ---------- tak terjawab ----------
  app.get('/unanswered', (c) => {
    const rows = db
      .prepare(
        `SELECT m.id, m.content, m.created_at AS createdAt, m.session_id AS sessionId, s.name FROM messages m JOIN chat_sessions s ON s.id = m.session_id
         WHERE m.role = 'user' AND m.out_of_scope = 1 ORDER BY m.id DESC LIMIT 500`,
      )
      .all();
    return c.json({ success: true, message: 'OK', data: rows });
  });

  // ---------- pengaturan ----------
  app.get('/settings', (c) => c.json({ success: true, message: 'OK', data: getSettings(db) }));

  app.put('/settings', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? '');
        if (k && !errors[k]) errors[k] = issue.message;
      }
      return fail(c, 422, 'VALIDATION', 'Periksa isian yang ditandai.', errors);
    }
    saveSettings(db, parsed.data);
    return c.json({ success: true, message: 'Pengaturan disimpan.', data: parsed.data });
  });

  app.get('/credit', async (c) => {
    try {
      return c.json({ success: true, message: 'OK', data: await ai.credit() });
    } catch (e) {
      console.error('[kredit]', e instanceof Error ? e.message : e);
      return fail(c, 502, 'CREDIT_UNAVAILABLE', 'Saldo tidak bisa diambil dari copilotku.');
    }
  });

  let modelCache: { at: number; ids: string[] } | null = null;
  app.get('/models', async (c) => {
    if (!modelCache || Date.now() - modelCache.at > 10 * 60_000) {
      try {
        modelCache = { at: Date.now(), ids: await ai.listModels() };
      } catch (e) {
        console.error('[models]', e instanceof Error ? e.message : e);
        return c.json({ success: true, message: 'Daftar model tidak bisa diambil.', data: { models: [getSettings(db).model], live: false } });
      }
    }
    return c.json({ success: true, message: 'OK', data: { models: modelCache.ids, live: true } });
  });

  return app;
}
