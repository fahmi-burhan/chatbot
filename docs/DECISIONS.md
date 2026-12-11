# DECISIONS — chatbot

Log keputusan produk dan teknis (diimpor ke `CLAUDE.md`). Status: **DISEPAKATI**, **ARAH SEMENTARA**, **USULAN**, **BELUM DIPUTUSKAN**, **DITUNDA**, **DIGANTIKAN** (sebutkan penggantinya). Keputusan lama tidak dihapus; bila berubah, tandai DIGANTIKAN lalu buat entri baru.

Semua entri D-001 sampai D-020 berasal dari sesi discovery pertama (2026-12-11).

## Produk

| ID | Keputusan | Status | Alasan / konteks | Alternatif | Konsekuensi | Tanggal |
|---|---|---|---|---|---|---|
| D-001 | Tujuan: demo cepat chatbot RAG yang berpotensi dikembangkan lebih serius | DISEPAKATI | Pernyataan pemilik | - | Kode tetap rapi dan mudah dikembangkan, tetapi fitur dijaga seminimal mungkin | 2026-12-11 |
| D-002 | Isi RAG untuk demo: dokumen akad milik pemilik. Ke depan RAG berisi materi | DISEPAKATI | Jawaban pemilik | Profil perusahaan, dokumentasi produk | Dokumen akad bersifat pribadi: tidak boleh masuk repo (repo publik, D-019). Jenis "materi" dan ukurannya BELUM DIPUTUSKAN | 2026-12-11 |
| D-003 | Halaman chat pengunjung berbentuk halaman penuh seperti chat AI: saat awal hanya ada kotak tulis, pengunjung langsung menulis | DISEPAKATI | Pernyataan pemilik, dipilih dari opsi | Widget gelembung; keduanya | Widget tertanam DITUNDA | 2026-12-11 |
| D-004 | Sebelum menjawab, bot melakukan profiling: nama, nama perusahaan (jika ada), domisili. Percakapan dimulai setelah ketiganya terjawab | DISEPAKATI | Pernyataan pemilik | - | Daftar isian profiling bisa bertambah nanti ("untuk saat ini") | 2026-12-11 |
| D-005 | Profiling memakai pertanyaan tetap tanpa AI (nol token) | DISEPAKATI | Hemat token, data tersimpan rapi | Dipandu AI | Teks pertanyaan bisa diubah di pengaturan admin (D-013) | 2026-12-11 |
| D-006 | Pesan pertama pengunjung ditahan selama profiling, lalu langsung dijawab begitu profiling selesai | DISEPAKATI | Jawaban pemilik | Minta tulis ulang | Pengunjung tidak perlu mengetik ulang pertanyaannya | 2026-12-11 |
| D-007 | Pertanyaan di luar RAG dijawab "tidak tahu", tanpa peringatan sisa kesempatan | DISEPAKATI | Jawaban pemilik | Tidak tahu + peringatan | - | 2026-12-11 |
| D-008 | Tiga pertanyaan di luar RAG **berturut-turut** membuat sesi dikunci: bot berhenti merespons, input dinonaktifkan dengan pesan penutup. Hitungan kembali ke nol bila pengunjung bertanya hal yang relevan | DISEPAKATI | Agar tidak boros token | Total per sesi; kunci per pengunjung; diam saja | Pengunjung bisa mulai sesi baru, tetapi harus profiling ulang | 2026-12-11 |
| D-009 | Bila pengunjung me-refresh atau kembali, sesi terakhir dilanjutkan (riwayat dan profil tetap, disimpan di browser); ada tombol "Mulai baru" | DISEPAKATI | Jawaban pemilik | Selalu baru; ingat profil saja | Sesi yang terkunci tetap terkunci saat dibuka ulang | 2026-12-11 |
| D-010 | Bahasa chatbot hanya Bahasa Indonesia | DISEPAKATI | Jawaban pemilik | Ikuti bahasa pengunjung | Instruksi sistem mewajibkan jawaban berbahasa Indonesia | 2026-12-11 |
| D-011 | Tidak ada pemberitahuan privasi untuk data profil | DISEPAKATI (untuk demo) | Hanya demo | Satu baris pemberitahuan; centang persetujuan | Perlu ditinjau ulang sebelum dipakai publik (UU PDP) | 2026-12-11 |
| D-012 | Halaman admin memakai satu akun dari `.env` | DISEPAKATI | Cukup untuk demo | Beberapa akun admin | Multi-admin DITUNDA | 2026-12-11 |
| D-013 | Fitur admin: (1) kelola RAG, (2) dashboard traffic, (3) daftar pengunjung + transkrip + ekspor CSV, (4) pertanyaan tak terjawab, (5) pengaturan bot: pesan sapaan, teks profiling, pesan penutup, model AI, instruksi tambahan | DISEPAKATI | Jawaban pemilik | - | Isi dashboard traffic sesuai opsi yang dipilih: sesi/pengunjung per hari, sesi selesai profiling, sesi terkunci, pemakaian token | 2026-12-11 |
| D-014 | Kelola RAG: unggah DOCX/TXT/MD; beberapa dokumen sekaligus, semua digabung ke prompt; hapus per dokumen; pratinjau isi teks (hanya baca) | DISEPAKATI | Jawaban pemilik | Satu dokumen | Edit teks langsung, aktif/nonaktif per dokumen, dan kotak uji tanya DITUNDA (tidak dipilih) | 2026-12-11 |
| D-015 | Pembatas penyalahgunaan sederhana: batas pesan per menit per IP, panjang pesan maksimal, batas pesan per sesi; angkanya diatur di admin | DISEPAKATI | Mencegah token bocor | Tanpa pembatas | Angka bawaan BELUM DIPUTUSKAN | 2026-12-11 |
| D-016 | Nama, warna, dan gaya tampilan dicari dari referensi skill ui-ux-pro-max | DISEPAKATI (cara); hasilnya USULAN | Jawaban pemilik | Netral; ditentukan pemilik | Usulan ada di mockup `docs/mockup/`, menunggu persetujuan | 2026-12-11 |

## Teknis

| ID | Keputusan | Status | Alasan / konteks | Alternatif | Konsekuensi | Tanggal |
|---|---|---|---|---|---|---|
| D-017 | Penyedia AI: copilotku.com (reseller kredit, API kompatibel OpenAI). Base URL di halaman integrasinya `https://anthropic.platfrom-claude.com/v1`; pemilik sudah mencocokkan dengan dashboard dan menerima risikonya untuk demo | DISEPAKATI | Pemilik sudah punya API key | API resmi penyedia model | Domain itu bukan milik Anthropic (ejaan "platfrom"). Base URL dan key di `.env` agar mudah diganti. Embeddings, streaming, prompt caching, dan rate limit tidak disebut di situsnya | 2026-12-11 |
| D-018 | Retrieval: seluruh isi dokumen RAG dimasukkan ke prompt (tanpa embedding/pencarian) | DISEPAKATI | copilotku tidak menyediakan embeddings; dokumen demo di bawah 10 halaman | Pencarian kata kunci FTS5; embedding lokal; layanan embedding lain | Token per pertanyaan sebanding dengan total dokumen. Untuk "materi" yang besar nanti perlu pencarian potongan (DITUNDA) | 2026-12-11 |
| D-019 | Repo GitHub publik `fahmi-burhan/chatbot`, jadi remote `origin` | DISEPAKATI | Permintaan pemilik | Privat | Dokumen RAG, database, `.env`, dan detail VPS tidak boleh masuk repo (`data/` di-ignore) | 2026-12-11 |
| D-020 | Stack: TypeScript, Hono (server), Vue 3 + Vite (client), SQLite `better-sqlite3`; satu server untuk chat, admin, dan API | DISEPAKATI | Mengikuti pola proyek pemilik (hudhudy) | Next.js; Express + HTML | Detail lain (Node 24, Tailwind + daisyUI, zod, Vitest, struktur folder seperti asify) ARAH SEMENTARA | 2026-12-11 |
| D-021 | Model AI bisa dipilih di pengaturan admin | DISEPAKATI | Jawaban pemilik | Tetap Haiku; tetap Sonnet | Model bawaan dan ID model persisnya BELUM DIPUTUSKAN (situs hanya memberi nama tampilan) | 2026-12-11 |
| D-022 | Deploy ke VPS milik pemilik | DISEPAKATI | Jawaban pemilik | Lokal saja; PaaS | Cara (PM2/Caddy/Docker) dan subdomain BELUM DIPUTUSKAN; detail host di `CLAUDE.local.md` | 2026-12-11 |

## Usulan yang menunggu persetujuan

| ID | Usulan | Status | Alasan |
|---|---|---|---|
| U-01 | AI diberi instruksi menjawab hanya dari dokumen dan menandai jawaban di luar dokumen dengan penanda tetap (mis. `[[DILUAR]]`). Server mengganti jawaban itu dengan teks "tidak tahu" yang tetap dan menambah hitungan | USULAN | Penentuan "di luar RAG" konsisten dan bisa dihitung server |
| U-02 | Pertanyaan ketiga berturut-turut di luar RAG langsung dijawab pesan penutup (bukan "tidak tahu" lalu kunci) | USULAN | Pengunjung tahu sebabnya sesi berakhir |
| U-03 | Pada pertanyaan perusahaan ada tombol cepat "Tidak ada" | USULAN | Perusahaan bersifat "jika ada" |
| U-04 | Sapaan/basa-basi (mis. "halo", "terima kasih") dijawab singkat dan tidak dihitung sebagai di luar RAG | USULAN | Agar sesi tidak terkunci karena sopan santun; perlu persetujuan pemilik |
| U-05 | Gaya tampilan dari referensi ui-ux-pro-max (lihat mockup) | USULAN | D-016 |
