import mammoth from 'mammoth';
import type { DB } from './db.ts';
import { now } from './db.ts';
import { estimateTokens } from './ai.ts';

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // D-033

export interface DocumentRow {
  id: number;
  name: string;
  kind: 'docx' | 'txt' | 'md';
  content: string;
  size_bytes: number;
  token_estimate: number;
  created_at: string;
}

export class DocumentError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function allDocuments(db: DB): Pick<DocumentRow, 'id' | 'name' | 'content'>[] {
  return db.prepare('SELECT id, name, content FROM documents ORDER BY id').all() as any[];
}

export function listDocuments(db: DB) {
  const rows = db.prepare('SELECT id, name, kind, size_bytes, token_estimate, created_at FROM documents ORDER BY id').all() as Omit<DocumentRow, 'content'>[];
  return rows.map((r) => ({ id: r.id, name: r.name, kind: r.kind, sizeBytes: r.size_bytes, tokenEstimate: r.token_estimate, createdAt: r.created_at }));
}

export function getDocument(db: DB, id: number) {
  const r = db.prepare('SELECT * FROM documents WHERE id = ?').get(id) as DocumentRow | undefined;
  if (!r) return undefined;
  return { id: r.id, name: r.name, kind: r.kind, sizeBytes: r.size_bytes, tokenEstimate: r.token_estimate, createdAt: r.created_at, content: r.content };
}

export function deleteDocument(db: DB, id: number): boolean {
  return db.prepare('DELETE FROM documents WHERE id = ?').run(id).changes > 0;
}

function kindOf(name: string): DocumentRow['kind'] | null {
  const ext = name.toLowerCase().split('.').pop();
  if (ext === 'docx' || ext === 'txt' || ext === 'md') return ext;
  return null;
}

/** Ambil teks dari berkas unggahan lalu simpan. Berkas asli tidak disimpan (D-033). */
export async function addDocument(db: DB, name: string, bytes: Buffer) {
  const kind = kindOf(name);
  if (!kind) throw new DocumentError('UNSUPPORTED_TYPE', 'Jenis berkas tidak didukung. Gunakan DOCX, TXT, atau MD.');
  if (bytes.length === 0) throw new DocumentError('EMPTY_FILE', 'Berkas kosong.');
  if (bytes.length > MAX_UPLOAD_BYTES) throw new DocumentError('TOO_LARGE', 'Berkas terlalu besar (maksimal 2 MB).');

  let text: string;
  if (kind === 'docx') {
    try {
      text = (await mammoth.extractRawText({ buffer: bytes })).value;
    } catch {
      throw new DocumentError('UNREADABLE', 'Berkas DOCX tidak bisa dibaca. Pastikan berkasnya tidak rusak.');
    }
  } else {
    text = bytes.toString('utf8').replace(/^﻿/, '');
  }
  text = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) throw new DocumentError('NO_TEXT', 'Tidak ada teks yang bisa diambil dari berkas ini.');

  const cleanName = name.replace(/[\\/]/g, '_').slice(0, 200);
  const info = db
    .prepare('INSERT INTO documents (name, kind, content, size_bytes, token_estimate, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(cleanName, kind, text, bytes.length, estimateTokens(text), now());
  return getDocument(db, Number(info.lastInsertRowid))!;
}
