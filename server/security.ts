import crypto from 'node:crypto';
import type { Context } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import type { DB } from './db.ts';
import { now } from './db.ts';

// ---------- IP pengunjung ----------

/** IP klien. Di belakang Caddy (koneksi dari loopback) pakai X-Forwarded-For. */
export function clientIp(c: Context): string {
  let remote = '';
  try {
    remote = getConnInfo(c).remote.address ?? '';
  } catch {
    /* lingkungan uji tanpa soket */
  }
  const loopback = !remote || remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  const xff = c.req.header('x-forwarded-for');
  if (loopback && xff) return xff.split(',')[0].trim();
  return remote || 'unknown';
}

// ---------- pembatas laju sederhana (di memori) ----------

export class RateLimiter {
  private hits = new Map<string, number[]>();
  /** true bila masih boleh; mencatat satu hit. */
  allow(key: string, limit: number, windowMs: number, at = Date.now()): boolean {
    const list = (this.hits.get(key) ?? []).filter((t) => at - t < windowMs);
    if (list.length >= limit) {
      this.hits.set(key, list);
      return false;
    }
    list.push(at);
    this.hits.set(key, list);
    if (this.hits.size > 10_000) this.sweep(windowMs, at);
    return true;
  }
  private sweep(windowMs: number, at: number) {
    for (const [k, v] of this.hits) if (!v.some((t) => at - t < windowMs)) this.hits.delete(k);
  }
}

// ---------- PIN admin (D-025) ----------

export const PIN_MAX_FAILS = 5;
export const PIN_LOCK_MS = 15 * 60_000;
export const ADMIN_SESSION_DAYS = 7;
export const ADMIN_COOKIE = 'admin_session';

export class PinGuard {
  private fails = new Map<string, { count: number; lockedUntil: number }>();

  lockedFor(ip: string, at = Date.now()): number {
    const f = this.fails.get(ip);
    if (!f || f.lockedUntil <= at) return 0;
    return f.lockedUntil - at;
  }
  fail(ip: string, at = Date.now()): void {
    const f = this.fails.get(ip);
    const count = f && f.lockedUntil <= at && f.count >= PIN_MAX_FAILS ? 1 : (f?.count ?? 0) + 1;
    this.fails.set(ip, { count, lockedUntil: count >= PIN_MAX_FAILS ? at + PIN_LOCK_MS : 0 });
  }
  succeed(ip: string): void {
    this.fails.delete(ip);
  }
}

export function pinMatches(given: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

export function createAdminSession(db: DB): { token: string; expires: Date } {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + ADMIN_SESSION_DAYS * 86400_000);
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now());
  db.prepare('INSERT INTO admin_sessions (token_hash, created_at, expires_at) VALUES (?, ?, ?)').run(hashToken(token), now(), expires.toISOString());
  return { token, expires };
}

export function validAdminSession(db: DB, token: string | undefined): boolean {
  if (!token) return false;
  const row = db.prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ?').get(hashToken(token)) as { expires_at: string } | undefined;
  return !!row && row.expires_at > now();
}

export function deleteAdminSession(db: DB, token: string | undefined): void {
  if (token) db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashToken(token));
}

// ---------- header keamanan ----------

export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
