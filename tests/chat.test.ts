import { describe, expect, it } from 'vitest';
import { addDoc, botTexts, lastState, profiledSession, send, setup } from './helpers.ts';
import { UNKNOWN_TEXT, dashFilter, tidyDashes } from '../server/chat.ts';
import { DEFAULT_SETTINGS, saveSettings, getSettings } from '../server/settings.ts';

describe('profiling', () => {
  it('menahan pertanyaan pertama, bertanya nama-perusahaan-domisili, lalu menjawab pertanyaan pertama', async () => {
    const { app, db, ai } = setup((q) => `Jawaban untuk: ${q}`);
    await addDoc(db);
    const r1 = await send(app, 'Apa isi pasal 1?');
    expect(r1.status).toBe(200);
    const id = r1.events.find((e) => e.event === 'session')!.data.id;
    expect(botTexts(r1.events)).toEqual([DEFAULT_SETTINGS.profileQ1]);
    expect(ai.calls).toHaveLength(0);

    const r2 = await send(app, 'Rina', id);
    expect(botTexts(r2.events)[0]).toBe('Terima kasih, Rina. Anda dari perusahaan apa?');
    expect(lastState(r2.events).quickReplies).toEqual(['Tidak ada']);

    const r3 = await send(app, 'Tidak ada', id);
    expect(botTexts(r3.events)).toEqual([DEFAULT_SETTINGS.profileQ3]);

    const r4 = await send(app, 'Bandung', id);
    const texts = botTexts(r4.events);
    expect(texts[0]).toContain('Terima kasih, Rina');
    expect(texts[1]).toBe('Jawaban untuk: Apa isi pasal 1?');
    expect(lastState(r4.events).status).toBe('active');
    expect(ai.calls).toHaveLength(1); // profiling tanpa AI (D-005)

    const s = db.prepare('SELECT name, company, city FROM chat_sessions WHERE id = ?').get(id);
    expect(s).toEqual({ name: 'Rina', company: null, city: 'Bandung' });
  });

  it('meminta ulang bila isian tidak valid (D-031)', async () => {
    const { app } = setup();
    const r1 = await send(app, 'halo');
    const id = r1.events.find((e) => e.event === 'session')!.data.id;
    const r2 = await send(app, '1', id);
    expect(botTexts(r2.events)[0]).toMatch(/nama Anda/);
    expect(lastState(r2.events).profileStep).toBe(0);
  });
});

describe('di luar dokumen', () => {
  it('menjawab "tidak tahu" dan mengunci sesi pada kali ketiga berturut-turut (D-007, D-008, D-026)', async () => {
    const { app, db } = setup((q) => (q.includes('pasal') ? 'Isi pasal.' : '[[DILUAR]]'));
    await addDoc(db);
    const { id, done } = await profiledSession(app, 'Cuaca hari ini?');
    expect(botTexts(done.events).at(-1)).toBe(UNKNOWN_TEXT);

    const r2 = await send(app, 'Resep nasi goreng?', id);
    expect(botTexts(r2.events)).toEqual([UNKNOWN_TEXT]);
    const r3 = await send(app, 'Siapa presiden?', id);
    expect(botTexts(r3.events)).toEqual([DEFAULT_SETTINGS.closingMessage]);
    expect(lastState(r3.events).status).toBe('locked');

    const r4 = await send(app, 'Apa isi pasal 1?', id);
    expect(r4.status).toBe(409);
    expect(r4.json.code).toBe('SESSION_LOCKED');
  });

  it('hitungan kembali ke nol setelah pertanyaan relevan', async () => {
    const { app, db } = setup((q) => (q.includes('pasal') ? 'Isi pasal.' : '[[DILUAR]]'));
    await addDoc(db);
    const { id } = await profiledSession(app, 'Cuaca?'); // 1
    await send(app, 'Resep?', id); // 2
    await send(app, 'Apa isi pasal 2?', id); // reset
    await send(app, 'Cuaca lagi?', id); // 1
    const r = await send(app, 'Resep lagi?', id); // 2
    expect(lastState(r.events).status).toBe('active');
    expect(db.prepare('SELECT strikes FROM chat_sessions WHERE id = ?').pluck().get(id)).toBe(2);
  });

  it('penanda tidak ikut terkirim sebagai potongan stream', async () => {
    const { app, db } = setup(() => '[[DILUAR]]');
    await addDoc(db);
    const { done } = await profiledSession(app, 'Cuaca?');
    const deltas = done.events.filter((e) => e.event === 'delta').map((e) => e.data.text).join('');
    expect(deltas).toBe('');
  });

  it('tanpa dokumen semua pertanyaan dianggap di luar dokumen, tanpa memanggil AI', async () => {
    const { app, ai } = setup();
    const { done } = await profiledSession(app, 'Apa isi pasal 1?');
    expect(botTexts(done.events).at(-1)).toBe(UNKNOWN_TEXT);
    expect(ai.calls).toHaveLength(0);
  });

  it('pertanyaan tak terjawab ditandai untuk halaman admin', async () => {
    const { app, db } = setup(() => '[[DILUAR]]');
    await addDoc(db);
    await profiledSession(app, 'Cuaca?');
    const n = db.prepare("SELECT COUNT(*) FROM messages WHERE role='user' AND out_of_scope=1").pluck().get();
    expect(n).toBe(1);
  });
});

describe('prompt', () => {
  it('memuat seluruh dokumen, instruksi tambahan, dan riwayat', async () => {
    const { app, db, ai } = setup(() => 'Ok.');
    await addDoc(db, 'Pasal 9: Denda 1% per hari.');
    saveSettings(db, { ...getSettings(db), extraInstructions: 'Sebut nomor pasal.' });
    const { id } = await profiledSession(app, 'Berapa denda?');
    await send(app, 'Lalu?', id);
    const last = ai.calls.at(-1)!;
    expect(last.messages[0].content).toContain('Pasal 9: Denda 1% per hari.');
    expect(last.messages[0].content).toContain('Sebut nomor pasal.');
    expect(last.messages.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(last.model).toBe('GPT-6.2 Astra');
  });
});

describe('pembatas (D-015, D-030)', () => {
  it('menolak pesan terlalu panjang', async () => {
    const { app } = setup();
    const r = await send(app, 'a'.repeat(1001));
    expect(r.status).toBe(422);
    expect(r.json.code).toBe('TOO_LONG');
  });

  it('menolak setelah batas pesan per menit per IP', async () => {
    const { app, db } = setup();
    saveSettings(db, { ...getSettings(db), ratePerMinute: 2 });
    expect((await send(app, 'satu', null, '9.9.9.9')).status).toBe(200);
    expect((await send(app, 'dua', null, '9.9.9.9')).status).toBe(200);
    const r = await send(app, 'tiga', null, '9.9.9.9');
    expect(r.status).toBe(429);
    expect((await send(app, 'lain', null, '8.8.8.8')).status).toBe(200);
  });

  it('menolak setelah batas pertanyaan per sesi', async () => {
    const { app, db } = setup(() => 'Ok.');
    await addDoc(db);
    saveSettings(db, { ...getSettings(db), maxMessagesPerSession: 2 });
    const { id } = await profiledSession(app, 'Pertanyaan 1');
    expect((await send(app, 'Pertanyaan 2', id)).status).toBe(200);
    const r = await send(app, 'Pertanyaan 3', id);
    expect(r.status).toBe(409);
    expect(r.json.code).toBe('SESSION_LIMIT');
  });
});

describe('melanjutkan sesi (D-009)', () => {
  it('mengembalikan riwayat dan status sesi', async () => {
    const { app, db } = setup(() => 'Ok.');
    await addDoc(db);
    const { id } = await profiledSession(app);
    const res = await app.request(`/api/chat/sessions/${id}`);
    const body = await res.json();
    expect(body.data.status).toBe('active');
    expect(body.data.messages.length).toBe(9);
  });
});

describe('galat AI', () => {
  it('jawaban kosong tidak dihitung sebagai di luar dokumen', async () => {
    const { app, db } = setup(() => '');
    await addDoc(db);
    const { id, done } = await profiledSession(app, 'Apa isi pasal 1?');
    expect(done.events.some((e) => e.event === 'error')).toBe(true);
    expect(db.prepare('SELECT strikes FROM chat_sessions WHERE id = ?').pluck().get(id)).toBe(0);
  });

  it('nama pengunjung tidak dikirim ke penyedia AI', async () => {
    const { app, db, ai } = setup(() => 'Ok.');
    await addDoc(db);
    await profiledSession(app, 'Apa isi pasal 1?');
    expect(JSON.stringify(ai.calls[0].messages)).not.toContain('Rina');
  });
});

describe('header SSE', () => {
  it('memakai no-transform agar proxy tidak mengompres aliran', async () => {
    const { app } = setup(() => 'Halo');
    const res = await app.request('/api/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'halo' }),
    });
    expect(res.headers.get('Cache-Control')).toContain('no-transform');
    await res.text();
  });
});

describe('tanda pisah panjang di jawaban AI', () => {
  it('diganti koma, baik di stream maupun di pesan tersimpan', async () => {
    const reply = 'Pasal 2 — Objek Akad: rumah tinggal —  bukan tanah.';
    const { app, db } = setup(() => reply);
    await addDoc(db);
    const { done } = await profiledSession(app);
    const streamed = done.events.filter((e) => e.event === 'delta').map((e) => e.data.text).join('');
    const expected = 'Pasal 2, Objek Akad: rumah tinggal, bukan tanah.';
    expect(streamed.trimEnd()).toBe(expected);
    expect(botTexts(done.events).at(-1)).toBe(expected);
    const stored = db.prepare("SELECT content FROM messages WHERE kind = 'answer'").pluck().get();
    expect(stored).toBe(expected);
  });

  it('tidak menyentuh tanda pisah pendek', () => {
    expect(tidyDashes('Pasal 1–3 berlaku')).toBe('Pasal 1–3 berlaku');
  });

  it('menyatukan spasi dan tanda pisah yang terpotong di batas stream', () => {
    const out: string[] = [];
    const f = dashFilter((t) => out.push(t));
    for (const part of ['Pasal 2 ', ' ', '— Objek', ' Akad']) f(part);
    expect(out.join('')).toBe('Pasal 2, Objek Akad');
  });
});
