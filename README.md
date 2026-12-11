# chatbot

Chatbot web berbasis RAG yang menjawab hanya dari dokumen yang diunggah admin, memprofil pengunjung sebelum menjawab, dan berhenti merespons bila pertanyaan terus di luar dokumen. Dilengkapi halaman admin untuk dokumen, traffic, transkrip, dan pengaturan.

- Kebutuhan produk: [docs/PRD.md](docs/PRD.md)
- Log keputusan: [docs/DECISIONS.md](docs/DECISIONS.md)
- Mockup awal: [docs/mockup/](docs/mockup/)

## Stack

Node 24 (TypeScript dijalankan langsung, tanpa build server), Hono, Vue 3 + Vite, SQLite (`better-sqlite3`), zod, Vitest. AI lewat API kompatibel OpenAI (copilotku).

## Menjalankan

1. Salin `.env.example` menjadi `.env`, isi `COPILOTKU_API_KEY` dan `ADMIN_PIN` (6 angka).
2. `npm ci`
3. `npm run dev` lalu buka http://localhost:3500 (chat) dan http://localhost:3500/admin (admin).

Perintah lain:

- `npm test`: test server (Vitest, AI tiruan)
- `npm run typecheck`: TypeScript server dan client
- `npm run build` lalu `npm start`: mode produksi (menyajikan `dist/`, hanya mendengar 127.0.0.1)

Database ada di `data/chatbot.db` (atau `DATABASE_PATH`); migrasi di `migrations/` dijalankan otomatis saat server mulai.
