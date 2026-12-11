import { openDatabase } from '../server/db.ts';
import { createApp } from '../server/app.ts';
import type { AiClient, CompleteOptions } from '../server/ai.ts';
import type { Config } from '../server/config.ts';

export const PIN = '123456';

/** AI palsu: jawaban ditentukan fungsi `reply` dari pertanyaan terakhir. */
export function fakeAi(reply: (question: string, opts: CompleteOptions) => string = () => 'Jawaban dari dokumen.') {
  const calls: CompleteOptions[] = [];
  const ai: AiClient & { calls: CompleteOptions[] } = {
    calls,
    async complete(opts) {
      calls.push(opts);
      const q = opts.messages[opts.messages.length - 1].content;
      const text = reply(q, opts);
      for (const part of text.match(/.{1,4}/gs) ?? []) opts.onDelta?.(part);
      return { text, tokensIn: 100, tokensOut: 10 };
    },
    async listModels() {
      return ['GPT-6.2 Astra', 'Haiku-5.5'];
    },
    async credit() {
      return { remainingUsd: 45.4, usedUsd: 29.6, capUsd: 75, rupiahPerUsd: 1000 };
    },
  };
  return ai;
}

export function setup(reply?: (q: string, opts: CompleteOptions) => string) {
  const db = openDatabase(':memory:');
  const ai = fakeAi(reply);
  const config: Config = { port: 0, databasePath: ':memory:', aiBaseUrl: 'http://ai.test/v1', aiApiKey: 'x', adminPin: PIN, production: false };
  const app = createApp({ db, ai, config });
  return { db, ai, app };
}

export interface SseEvent {
  event: string;
  data: any;
}

export async function send(app: ReturnType<typeof setup>['app'], text: string, sessionId?: string | null, ip = '10.0.0.1') {
  const res = await app.request('/api/chat/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify({ text, sessionId }),
  });
  if (!res.headers.get('content-type')?.includes('text/event-stream')) {
    return { status: res.status, json: await res.json(), events: [] as SseEvent[] };
  }
  const raw = await res.text();
  const events: SseEvent[] = raw
    .split('\n\n')
    .filter((b) => b.trim())
    .map((b) => {
      const ev = /^event: (.*)$/m.exec(b)?.[1] ?? 'message';
      const data = /^data: (.*)$/m.exec(b)?.[1] ?? '{}';
      return { event: ev, data: JSON.parse(data) };
    });
  return { status: res.status, json: null, events };
}

export function botTexts(events: SseEvent[]): string[] {
  return events.filter((e) => e.event === 'message' && e.data.message.role === 'bot').map((e) => e.data.message.content);
}

export function lastState(events: SseEvent[]) {
  return [...events].reverse().find((e) => e.event === 'state')?.data;
}

/** Mulai sesi lalu selesaikan profiling. Mengembalikan id sesi. */
export async function profiledSession(app: ReturnType<typeof setup>['app'], first = 'Apa isi pasal 1?') {
  const r = await send(app, first);
  const id = r.events.find((e) => e.event === 'session')!.data.id as string;
  await send(app, 'Rina', id);
  await send(app, 'Tidak ada', id);
  const done = await send(app, 'Bandung', id);
  return { id, done };
}

export async function addDoc(db: ReturnType<typeof setup>['db'], text = 'Pasal 1: Para pihak sepakat.') {
  const { addDocument } = await import('../server/documents.ts');
  return addDocument(db, 'akad.txt', Buffer.from(text));
}
