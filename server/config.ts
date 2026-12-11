import path from 'node:path';

export interface Config {
  port: number;
  databasePath: string;
  aiBaseUrl: string;
  aiApiKey: string;
  adminPin: string;
  production: boolean;
}

export const ROOT = path.resolve(import.meta.dirname, '..');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const production = env.NODE_ENV === 'production';
  const adminPin = (env.ADMIN_PIN ?? '').trim();
  if (!/^\d{6}$/.test(adminPin)) {
    throw new Error('ADMIN_PIN di .env harus tepat 6 angka.');
  }
  const aiBaseUrl = (env.COPILOTKU_BASE_URL ?? '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//.test(aiBaseUrl)) {
    throw new Error('COPILOTKU_BASE_URL di .env belum diisi dengan URL yang benar.');
  }
  return {
    port: Number(env.PORT) || 3500,
    databasePath: env.DATABASE_PATH?.trim() || path.join(ROOT, 'data', 'chatbot.db'),
    aiBaseUrl,
    aiApiKey: (env.COPILOTKU_API_KEY ?? '').trim(),
    adminPin,
    production,
  };
}
