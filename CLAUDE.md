# chatbot

Chatbot web berbasis RAG: menjawab hanya dari dokumen yang diunggah admin, memprofil pengunjung (nama, perusahaan, domisili) sebelum menjawab, dan mengunci sesi setelah tiga pertanyaan di luar dokumen berturut-turut. Ada halaman admin untuk dokumen, traffic, transkrip, dan pengaturan. Tujuan: demo cepat yang bisa dikembangkan serius (D-001).

**Tahap saat ini: versi demo dibangun dan di-deploy ke `chat.namla.id`** (lihat `docs/HANDOFF.md`).

## Bahasa

- Percakapan, UI, dokumen, komentar, dan pesan commit: Bahasa Indonesia. Istilah teknis boleh Inggris.
- Identifier (nama berkas, tabel, kolom, fungsi, kode galat, status): Bahasa Inggris.
- Format tanggal/angka gaya Indonesia (`11/12/2026 14.30 WIB`, `1.250.000`).

## Sumber kebenaran

- @docs/DECISIONS.md (log keputusan beserta statusnya)
- @docs/HANDOFF.md (posisi proyek dan hal terbuka). Baca di awal sesi, perbarui di akhir sesi.
- `docs/PRD.md`: kebutuhan produk dan pertanyaan terbuka.
- `DESIGN.md`: arah desain (token, tipografi, bentuk, tata letak, teks UI) beserta alasannya (D-039).
- `docs/mockup/`: mockup HTML statis awal (sudah digantikan `DESIGN.md` untuk tampilan).

Urutan acuan bila berbeda: (1) instruksi terbaru pemilik yang eksplisit, (2) keputusan DISEPAKATI di `docs/DECISIONS.md`, (3) kode yang ada, (4) usulan agent. Bila dua sumber berwenang bertentangan: berhenti, jelaskan, dan tanya.

## Status informasi

- **DISEPAKATI**: dinyatakan atau disetujui pemilik secara eksplisit.
- **ARAH SEMENTARA**: titik awal yang wajar, belum dikunci.
- **USULAN**: rekomendasi agent, belum disetujui.
- **BELUM DIPUTUSKAN**: harus digali; dilarang dikarang.
- **DITUNDA**: sengaja di luar ruang lingkup saat ini.

Jangan menaikkan status menjadi DISEPAKATI sebelum pemilik menyetujuinya. Setelah pemilik memutuskan: catat di `docs/DECISIONS.md`, sesuaikan `docs/PRD.md`, perbarui `docs/HANDOFF.md`.

## Larangan utama

- Jangan mengisi kekosongan informasi dengan asumsi; tanyakan.
- Jangan menambah fitur yang tidak diminta (lihat PRD §10 untuk yang DITUNDA). Jangan overkill.
- **Repo ini publik** (D-019): jangan commit `.env`, API key, dokumen RAG (dokumen akad pemilik), database, data pengunjung, atau detail host VPS (simpan di `CLAUDE.local.md`, di-ignore git).
- Jangan membaca atau menulis `.env`; pakai `.env.example` untuk contoh.
- Jangan menulis versi pustaka atau ID model dari ingatan; periksa sumbernya.

## Aturan inti produk (ringkas, detail di PRD)

- Profiling memakai teks tetap tanpa AI; pesan pertama ditahan lalu dijawab setelah profiling (D-005, D-006).
- Seluruh isi dokumen masuk prompt; tidak ada embedding (D-018).
- Di luar dokumen → "tidak tahu"; 3x berturut-turut → sesi dikunci, tidak ada panggilan AI lagi (D-007, D-008). Aturan ini ditegakkan di server.
- AI lewat copilotku.com (API kompatibel OpenAI); base URL dan key dari `.env` (D-017).

## Stack

DISEPAKATI (D-020): TypeScript, Hono, Vue 3 + Vite, SQLite `better-sqlite3`, satu server.
ARAH SEMENTARA: Node 24 (`.nvmrc`, TypeScript dijalankan langsung lewat type stripping: impor memakai `.ts`, hanya sintaks yang bisa dihapus), CSS biasa dengan token warna (D-036), zod, Vitest, SQL terparameter dengan migrasi `.sql`.

Struktur: `server/` (Hono; `app.ts` rute, `chat.ts` aturan chat, `admin.ts` API admin, `ai.ts` klien copilotku), `client/` (Vue; `pages/`, `components/`, `styles.css`), `migrations/`, `tests/`, `data/` (git-ignored), `docs/`.

Perintah: `npm run dev` (port 3500), `npm test`, `npm run typecheck`, `npm run build`, `npm start`. Untuk uji di browser tanpa PIN asli: konfigurasi `chatbot-test` di `.claude/launch.json` memuat `.env.test.local` (git-ignored, PIN uji dan `data/test.db`).

## Tampilan

Kerja UI: baca `DESIGN.md` dulu, lalu pakai antislop sebagai filter (dial ENERGY 1 / RHYTHM 1 / MOTION 1). Audit disimpan di `anti-slop/audit-NNN-YYYY-MM-DD.md`; perbaikan hanya untuk nomor yang dipilih pemilik.

## Tampilan form

Fokus isian seragam sejak awal: tepi warna primary + cincin lembut menempel di tepi; tombol, kotak centang, dan tautan hanya bergaris saat `:focus-visible`. Galat isian dan banner galat hilang begitu isian diubah. Periksa di browser dengan klik dan Tab, tema terang dan gelap, termasuk isian bergalat.

## Saat implementasi

- Perubahan sekecil mungkin, validasi input di batas sistem, aturan bisnis di server.
- Sebelum menyatakan selesai: jalankan test dan type-check, periksa diff, perbarui dokumen, sebutkan apa yang diuji dan yang belum.

## Format laporan

**Hasil**, **File terdampak**, **Keputusan** (disepakati atau usulan), **Verifikasi** (yang benar-benar dijalankan), **Belum selesai / risiko**.
