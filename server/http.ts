import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

/** Respons penolakan seragam: { success: false, message, code, errors? }. */
export function fail(c: Context, status: ContentfulStatusCode, code: string, message: string, errors?: Record<string, string>) {
  return c.json({ success: false, message, code, ...(errors ? { errors } : {}) }, status);
}
