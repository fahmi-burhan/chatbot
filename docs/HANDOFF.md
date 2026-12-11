# HANDOFF — chatbot

Posisi proyek untuk sesi berikutnya (dimuat otomatis lewat `CLAUDE.md`). Perbarui di akhir setiap sesi.

## Posisi (2026-12-11)

- Discovery putaran pertama selesai; keputusan D-001–D-022 di `docs/DECISIONS.md`.
- Repo GitHub publik `fahmi-burhan/chatbot` dibuat dan dipasang sebagai remote `origin` (D-019).
- Berkas dasar: `CLAUDE.md`, `README.md`, `.gitignore` (mengabaikan `data/`, `.env`, database), `.editorconfig`, `.gitattributes` (LF), `.nvmrc` (24), `.env.example`.
- `docs/PRD.md` v0.1 ditulis.
- `docs/mockup/index.html`: mockup HTML statis interaktif. Isinya chat pengunjung (awal, profiling, percakapan, terkunci; simulasi kata kunci), masuk admin, dan admin (Dashboard, Dokumen, Pengunjung + transkrip, Tak terjawab, Pengaturan dengan galat per isian). Ada dua palet usulan dari ui-ux-pro-max (A: Ungu AI, B: Navy + emas) dan tema terang/gelap. Font Inter. Nama bot "Asisten" hanya placeholder.
- Diperiksa di browser bawaan: alur profiling → jawaban pertanyaan awal → 3x di luar dokumen → terkunci; galat masuk dan galat Pengaturan (fokus ke isian galat pertama, galat hilang saat diketik); laci transkrip; dashboard tema gelap. Lebar yang dicek: ±530–790 px dan 1366 px (dashboard admin dan percakapan). Lebar HP 375 px belum dicek.
- Belum ada kode aplikasi.

## Menunggu pemilik

1. Persetujuan PRD v0.1 dan usulan U-01–U-05 (`docs/DECISIONS.md`).
2. Pilih palet A atau B (atau arahan lain) dan nama bot.
3. Pertanyaan terbuka PRD §9: model bawaan + ID model, streaming/prompt caching copilotku, angka pembatas, validasi profiling, lama simpan data, batas ukuran unggah, cara deploy.

## Langkah berikutnya (setelah disetujui)

Rencana build bertahap (DESIGN/rencana fase belum ditulis): fondasi Hono + Vue + SQLite → chat + profiling + aturan kunci → admin dokumen → admin pengunjung/tak terjawab/dashboard → pengaturan + pembatas → deploy VPS.
