# chatbot

Chatbot web berbasis RAG yang menjawab hanya dari dokumen yang diunggah admin, memprofil pengunjung sebelum menjawab, dan berhenti merespons bila pertanyaan terus di luar dokumen. Dilengkapi halaman admin untuk dokumen, traffic, transkrip, dan pengaturan.

**Status:** tahap perencanaan. Belum ada kode aplikasi.

- Kebutuhan produk: [docs/PRD.md](docs/PRD.md)
- Log keputusan: [docs/DECISIONS.md](docs/DECISIONS.md)
- Mockup awal: [docs/mockup/](docs/mockup/)

## Rencana stack

TypeScript, Hono, Vue 3 + Vite, SQLite. AI lewat API kompatibel OpenAI (base URL dan key di `.env`, lihat `.env.example`).
