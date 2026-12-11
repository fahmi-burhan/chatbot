import { describe, expect, it } from 'vitest';
import { addDoc, PIN, profiledSession, send, setup } from './helpers.ts';

type App = ReturnType<typeof setup>['app'];

async function login(app: App, pin = PIN, ip = '10.1.1.1') {
  return app.request('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify({ pin }),
  });
}

async function cookieOf(app: App) {
  const res = await login(app);
  return res.headers.get('set-cookie')!.split(';')[0];
}

describe('masuk admin dengan PIN (D-025)', () => {
  it('menolak tanpa sesi, menerima PIN benar', async () => {
    const { app } = setup();
    expect((await app.request('/api/admin/me')).status).toBe(401);
    const res = await login(app);
    expect(res.status).toBe(200);
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    const me = await app.request('/api/admin/me', { headers: { cookie: cookie.split(';')[0] } });
    expect(me.status).toBe(200);
  });

  it('mengunci setelah 5 PIN salah dari satu IP', async () => {
    const { app } = setup();
    for (let i = 0; i < 4; i++) expect((await login(app, '000000')).status).toBe(401);
    const fifth = await login(app, '000000');
    expect((await fifth.json()).message).toMatch(/dikunci/);
    const locked = await login(app, PIN);
    expect(locked.status).toBe(429);
    expect((await login(app, PIN, '10.2.2.2')).status).toBe(200);
  });

  it('memvalidasi format PIN', async () => {
    const { app } = setup();
    const res = await login(app, '12ab');
    expect(res.status).toBe(422);
  });

  it('keluar menghapus sesi', async () => {
    const { app } = setup();
    const cookie = await cookieOf(app);
    await app.request('/api/admin/logout', { method: 'POST', headers: { cookie } });
    expect((await app.request('/api/admin/me', { headers: { cookie } })).status).toBe(401);
  });

  it('menolak permintaan dari origin lain', async () => {
    const { app } = setup();
    const res = await app.request('http://chat.test/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: 'https://jahat.test', host: 'chat.test' },
      body: JSON.stringify({ pin: PIN }),
    });
    expect(res.status).toBe(403);
  });
});

describe('dokumen', () => {
  it('unggah TXT, daftar, pratinjau, hapus', async () => {
    const { app } = setup();
    const cookie = await cookieOf(app);
    const form = new FormData();
    form.append('file', new File(['Pasal 1: Contoh.'], 'akad.txt', { type: 'text/plain' }));
    const up = await app.request('/api/admin/documents', { method: 'POST', body: form, headers: { cookie } });
    expect(up.status).toBe(201);
    const id = (await up.json()).data.id;
    const list = await (await app.request('/api/admin/documents', { headers: { cookie } })).json();
    expect(list.data.documents).toHaveLength(1);
    expect(list.data.totalTokens).toBeGreaterThan(0);
    const one = await (await app.request(`/api/admin/documents/${id}`, { headers: { cookie } })).json();
    expect(one.data.content).toBe('Pasal 1: Contoh.');
    const del = await app.request(`/api/admin/documents/${id}`, { method: 'DELETE', headers: { cookie } });
    expect(del.status).toBe(200);
  });

  it('menolak jenis berkas lain', async () => {
    const { app } = setup();
    const cookie = await cookieOf(app);
    const form = new FormData();
    form.append('file', new File(['x'], 'akad.pdf'));
    const res = await app.request('/api/admin/documents', { method: 'POST', body: form, headers: { cookie } });
    expect(res.status).toBe(422);
    expect((await res.json()).code).toBe('UNSUPPORTED_TYPE');
  });
});

describe('pengunjung, tak terjawab, dashboard, pengaturan', () => {
  it('menampilkan data sesi', async () => {
    const { app, db } = setup(() => '[[DILUAR]]');
    await addDoc(db);
    const { id } = await profiledSession(app, 'Cuaca?');
    const cookie = await cookieOf(app);

    const list = await (await app.request('/api/admin/sessions?q=Rin', { headers: { cookie } })).json();
    expect(list.data[0]).toMatchObject({ id, name: 'Rina', city: 'Bandung', status: 'active' });

    const csv = await (await app.request('/api/admin/sessions.csv', { headers: { cookie } })).text();
    expect(csv).toContain('"Rina","Tidak ada","Bandung"');

    const un = await (await app.request('/api/admin/unanswered', { headers: { cookie } })).json();
    expect(un.data[0].content).toBe('Cuaca?');

    const stats = await (await app.request('/api/admin/stats?days=14', { headers: { cookie } })).json();
    expect(stats.data).toMatchObject({ sessions: 1, profiled: 1, locked: 0 });
    expect(stats.data.perDay).toHaveLength(14);
    expect(stats.data.tokensIn).toBe(100);

    const tr = await (await app.request(`/api/admin/sessions/${id}`, { headers: { cookie } })).json();
    expect(tr.data.messages.length).toBeGreaterThan(5);
  });

  it('menyimpan pengaturan dan memvalidasi isian', async () => {
    const { app } = setup();
    const cookie = await cookieOf(app);
    const cur = (await (await app.request('/api/admin/settings', { headers: { cookie } })).json()).data;
    const bad = await app.request('/api/admin/settings', {
      method: 'PUT',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...cur, greeting: '', ratePerMinute: 0 }),
    });
    expect(bad.status).toBe(422);
    const errs = (await bad.json()).errors;
    expect(Object.keys(errs).sort()).toEqual(['greeting', 'ratePerMinute']);

    const ok = await app.request('/api/admin/settings', {
      method: 'PUT',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...cur, greeting: 'Selamat datang!' }),
    });
    expect(ok.status).toBe(200);
    const conf = await (await app.request('/api/chat/config')).json();
    expect(conf.data.greeting).toBe('Selamat datang!');
  });

  it('daftar model dari penyedia', async () => {
    const { app } = setup();
    const cookie = await cookieOf(app);
    const res = await (await app.request('/api/admin/models', { headers: { cookie } })).json();
    expect(res.data.models).toContain('GPT-6.2 Astra');
  });
});

it('sesi pengunjung bisa dimulai tanpa login', async () => {
  const { app } = setup();
  const r = await send(app, 'Halo');
  expect(r.status).toBe(200);
});
