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
| D-012 | Halaman admin memakai satu akun dari `.env` | DIGANTIKAN oleh D-025 | Cukup untuk demo | Beberapa akun admin | Multi-admin DITUNDA | 2026-12-11 |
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

## Putaran kedua (2026-12-11)

| ID | Keputusan | Status | Alasan / konteks | Alternatif | Konsekuensi | Tanggal |
|---|---|---|---|---|---|---|
| D-023 | Profiling tetap berbentuk percakapan, bukan form singkat | DISEPAKATI | Pemilik bertanya apakah form lebih hemat; keduanya nol token karena profiling tanpa AI (D-005), jadi bentuk chat dipertahankan | Form singkat | - | 2026-12-11 |
| D-024 | AI menandai jawaban di luar dokumen dengan penanda tetap `[[DILUAR]]`; server menggantinya dengan teks "tidak tahu" tetap dan menambah hitungan (dulu U-01) | DISEPAKATI | Disetujui pemilik | - | Penentuan di luar dokumen tetap oleh AI, bisa keliru | 2026-12-11 |
| D-025 | Masuk admin cukup dengan PIN 6 angka dari `.env` (`ADMIN_PIN`). Lima PIN salah dari satu IP → masuk ditolak 15 menit. Sesi admin 7 hari (cookie httpOnly, token acak yang disimpan sebagai hash) | DISEPAKATI | Permintaan pemilik; pengaman dipilih pemilik | Username + kata sandi (D-012); tanpa batas percobaan | Menggantikan D-012 | 2026-12-11 |
| D-026 | Pertanyaan ketiga berturut-turut di luar dokumen langsung dijawab pesan penutup (dulu U-02) | DISEPAKATI | Disetujui pemilik | "Tidak tahu" lalu kunci | - | 2026-12-11 |
| D-027 | Tombol cepat "Tidak ada" pada pertanyaan perusahaan (dulu U-03) | DISEPAKATI | Disetujui pemilik | Ketik manual | - | 2026-12-11 |
| D-028 | Sapaan/basa-basi dijawab singkat dan tidak dihitung sebagai di luar dokumen (dulu U-04) | DISEPAKATI | Disetujui pemilik | Dihitung | Instruksi sistem membedakan basa-basi dari pertanyaan | 2026-12-11 |
| D-029 | Tampilan: palet B navy + emas (emas di logo, avatar bot, penanda menu aktif, kartu angka), tema terang dan gelap, font Inter, nama bot "Asisten" (dulu U-05) | DISEPAKATI | Pilihan pemilik | Palet A ungu | Nama bot tetap di kode, tidak diatur di admin | 2026-12-11 |
| D-030 | Angka bawaan pembatas: 10 pesan per menit per IP, pesan maksimal 1.000 karakter, 50 pesan pengunjung per sesi (bisa diubah di admin) | DISEPAKATI | Rekomendasi agent, diterima pemilik (Q4) | - | Pesan yang melewati batas ditolak dengan penjelasan, tanpa panggilan AI | 2026-12-11 |
| D-031 | Validasi profiling: nama dan domisili 2–60 karakter, perusahaan 2–100 karakter atau "Tidak ada"; ketiganya harus memuat huruf. Isian tidak valid → bot meminta ulang dengan teks tetap | DISEPAKATI | Rekomendasi agent, diterima pemilik (Q5) | Tanpa validasi | Nol token | 2026-12-11 |
| D-032 | Sesi pengunjung beserta transkripnya dihapus otomatis 180 hari setelah aktivitas terakhir | DISEPAKATI | Rekomendasi agent, diterima pemilik (Q6) | Simpan selamanya | Statistik lama ikut hilang | 2026-12-11 |
| D-033 | Unggah dokumen maksimal 2 MB per berkas; yang disimpan hanya teks hasil ekstraksi (berkas asli tidak disimpan) | DISEPAKATI | Rekomendasi agent ("sisanya oke", Q7) | - | Pratinjau menampilkan teks hasil ekstraksi | 2026-12-11 |
| D-034 | Riwayat yang ikut dikirim ke AI: 6 pasang tanya-jawab terakhir | DISEPAKATI | Rekomendasi agent ("sisanya oke") | Seluruh riwayat | Membatasi token per pertanyaan | 2026-12-11 |
| D-035 | Deploy: `chat.namla.id`, port 3500, pm2 + Caddy + `deploy-app` seperti aplikasi lain di VPS; database `/srv/database/chatbot/chatbot.db` (ikut backup harian); `.env` lokal disalin ke VPS tanpa dibaca agent | DISEPAKATI | Permintaan pemilik; port dipilih agent | - | Detail host di `CLAUDE.local.md` | 2026-12-11 |
| D-036 | Gaya ditulis sebagai CSS biasa dengan token warna dari mockup (tanpa Tailwind/daisyUI) | ARAH SEMENTARA | Pilihan teknis agent: mockup sudah lengkap, dan menghindari gaya fokus bawaan daisyUI | Tailwind + daisyUI | - | 2026-12-11 |

## Putaran ketiga (2026-12-11)

| ID | Keputusan | Status | Alasan / konteks | Alternatif | Konsekuensi | Tanggal |
|---|---|---|---|---|---|---|
| D-037 | Model bawaan `GPT-6.2 Astra` (ID persis dari `GET /v1/models`) | DISEPAKATI | Permintaan pemilik | Haiku-5.5, Sonnet-5.5 | Model penalaran: dikirim `reasoning_effort: "low"`, `max_tokens` 2.000. Tetap bisa diganti di Pengaturan (D-021) | 2026-12-11 |
| D-038 | Dashboard admin menampilkan sisa saldo copilotku (angka saja, tanpa nama/email akun) | ARAH SEMENTARA | Pemilik meminta cek saldo; agent menambahkannya ke dashboard agar tidak perlu dicek manual | Cek manual di situs copilotku | Satu panggilan `GET /v1/kredit` tiap dashboard dibuka | 2026-12-11 |

## Putaran keempat (2026-12-13)

| ID | Keputusan | Status | Alasan / konteks | Alternatif | Konsekuensi | Tanggal |
|---|---|---|---|---|---|---|
| D-039 | Tampilan chat dan admin dibangun ulang dengan aturan antislop; arah desain ditulis di `DESIGN.md` dengan dial ENERGY 1 / RHYTHM 1 / MOTION 1 ("tenang, seperti dokumen"). Palet, tema, dan font tetap D-029 | DISEPAKATI | Permintaan pemilik; mode "keduanya" (diterapkan saat membangun, lalu diaudit) | Hanya audit; hanya chat | Kerja UI berikutnya membaca `DESIGN.md` dulu. Audit di `anti-slop/` | 2026-12-13 |
| D-040 | Ikon bintang di logo dan avatar bot dipertahankan sebagai pengecualian aturan ikon AI generik (antislop R-04) | DISEPAKATI | Pilihan pemilik | Ganti ikon | Dicatat di `DESIGN.md` | 2026-12-13 |
| D-041 | Rincian bentuk hasil bangun ulang: rujukan "Pasal N" di jawaban bot bergaris bawah emas; jawaban bot tanpa gelembung; register angka di dashboard menggantikan kartu kembar; daftar tak terjawab jadi fokus dashboard; menu admin dikelompokkan "Pantau" dan "Kelola"; "Mulai baru" menjadi "Sesi baru" | USULAN | Usulan agent dalam `DESIGN.md`, sudah di-deploy agar bisa dicoba | Tampilan lama | Bisa diubah setelah pemilik mencoba | 2026-12-13 |
| D-042 | Semua temuan audit 001 diperbaiki: tanda pisah panjang di jawaban AI diganti koma oleh server (plus larangan di instruksi sistem); "Profiling" disebut "Perkenalan" di admin dan CSV; sapaan bawaan "Apa yang ingin Anda ketahui dari dokumen?"; teks sesi terkunci tidak berulang; nama "Asisten" di halaman masuk | DISEPAKATI | Pemilik memilih "perbaiki semua 1–5" | Sebagian saja | Jawaban lama yang tersimpan tidak diubah | 2026-12-13 |

## Usulan

Semua usulan U-01 sampai U-05 sudah disetujui (D-024, D-026–D-029).
