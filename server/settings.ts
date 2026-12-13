import { z } from 'zod';
import type { DB } from './db.ts';

export const DEFAULT_MODEL = 'GPT-6.2 Astra';

export const settingsSchema = z.object({
  greeting: z.string().trim().min(1, 'Wajib diisi.').max(200, 'Maksimal 200 karakter.'),
  profileQ1: z.string().trim().min(1, 'Wajib diisi.').max(300, 'Maksimal 300 karakter.'),
  profileQ2: z.string().trim().min(1, 'Wajib diisi.').max(300, 'Maksimal 300 karakter.'),
  profileQ3: z.string().trim().min(1, 'Wajib diisi.').max(300, 'Maksimal 300 karakter.'),
  closingMessage: z.string().trim().min(1, 'Wajib diisi.').max(600, 'Maksimal 600 karakter.'),
  model: z.string().trim().min(1, 'Wajib dipilih.').max(100),
  extraInstructions: z.string().trim().max(2000, 'Maksimal 2.000 karakter.'),
  ratePerMinute: z.coerce.number({ error: 'Harus angka.' }).int('Harus bilangan bulat.').min(1, 'Minimal 1.').max(1000, 'Maksimal 1.000.'),
  maxMessageChars: z.coerce.number({ error: 'Harus angka.' }).int('Harus bilangan bulat.').min(20, 'Minimal 20.').max(10000, 'Maksimal 10.000.'),
  maxMessagesPerSession: z.coerce.number({ error: 'Harus angka.' }).int('Harus bilangan bulat.').min(1, 'Minimal 1.').max(1000, 'Maksimal 1.000.'),
});

export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  greeting: 'Apa yang ingin Anda ketahui dari dokumen?',
  profileQ1: 'Sebelum saya jawab, boleh kenalan dulu? Siapa nama Anda?',
  profileQ2: 'Terima kasih, {nama}. Anda dari perusahaan apa?',
  profileQ3: 'Terakhir, Anda berdomisili di kota mana?',
  closingMessage:
    'Maaf, sepertinya pertanyaan Anda di luar cakupan yang bisa saya bantu. Sesi ini saya akhiri. Silakan mulai sesi baru bila ada pertanyaan tentang dokumen.',
  model: DEFAULT_MODEL,
  extraInstructions: '',
  ratePerMinute: 10,
  maxMessageChars: 1000,
  maxMessagesPerSession: 50,
};

export function getSettings(db: DB): Settings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const stored: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      stored[r.key] = JSON.parse(r.value);
    } catch {
      /* abaikan nilai rusak */
    }
  }
  const merged = { ...DEFAULT_SETTINGS, ...stored };
  const parsed = settingsSchema.safeParse(merged);
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}

export function saveSettings(db: DB, s: Settings): void {
  const up = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  db.transaction(() => {
    for (const [k, v] of Object.entries(s)) up.run(k, JSON.stringify(v));
  })();
}
