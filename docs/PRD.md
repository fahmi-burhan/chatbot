# PRD — chatbot

Versi 0.1 · 2026-12-11 · status dokumen: draf discovery pertama.

Setiap pernyataan diberi status (lihat `CLAUDE.md`). Rujukan `D-xxx` dan `U-xx` ada di `docs/DECISIONS.md`. Yang tidak berstatus DISEPAKATI tidak boleh dibangun sebagai aturan tetap sebelum disetujui pemilik.

## 1. Ringkasan

Chatbot web yang menjawab pertanyaan pengunjung **hanya** berdasarkan dokumen yang diunggah admin (RAG), memprofil pengunjung sebelum menjawab, dan berhenti merespons bila pengunjung terus bertanya di luar dokumen. Dibangun untuk demo cepat yang bisa dikembangkan lebih serius (D-001).

- Isi demo: dokumen akad pemilik. Ke depan: materi (D-002).
- Bahasa: Indonesia saja (D-010).
- AI lewat API copilotku.com yang kompatibel OpenAI (D-017).

## 2. Tujuan dan ukuran keberhasilan demo

| Tujuan | Ukuran (hipotesis, USULAN) |
|---|---|
| Pengunjung bisa bertanya tentang isi dokumen dan mendapat jawaban yang benar | Penguji menanyakan 10 hal dari dokumen; semua dijawab sesuai dokumen |
| Bot tidak mengarang di luar dokumen | 10 pertanyaan di luar dokumen dijawab "tidak tahu" |
| Token tidak boros | Sesi terkunci setelah 3 pertanyaan di luar dokumen berturut-turut; profiling tanpa token |
| Admin bisa mengelola dan memantau tanpa menyentuh kode | Unggah dokumen, lihat traffic, transkrip, dan ubah pengaturan dari halaman admin |

## 3. Pengguna

| Peran | Keterangan | Status |
|---|---|---|
| Pengunjung | Siapa saja yang membuka halaman chat, tanpa login | DISEPAKATI |
| Admin | Satu akun, kredensial dari `.env` (D-012) | DISEPAKATI |

## 4. Alur pengunjung

```text
Buka halaman ──► Layar awal: sapaan + kotak tulis (D-003)
                     │ pengunjung menulis pertanyaan pertama
                     ▼
               Pertanyaan ditahan (D-006)
                     ▼
               Profiling, teks tetap, tanpa AI (D-004, D-005)
                 1. Nama
                 2. Nama perusahaan (boleh tidak ada)
                 3. Domisili
                     ▼
               Pertanyaan pertama langsung dijawab (D-006)
                     ▼
               Percakapan ──► di luar dokumen? ──ya──► "tidak tahu", hitungan +1 (D-007)
                     ▲               │tidak                      │
                     └── hitungan=0 ◄┘              hitungan = 3 berturut-turut?
                                                                 │ya
                                                                 ▼
                                                   Sesi dikunci: pesan penutup,
                                                   input nonaktif, tombol "Mulai baru" (D-008)
```

### 4.1 Layar awal (DISEPAKATI, D-003)
- Halaman penuh seperti chat AI. Di tengah: sapaan (teks dari pengaturan admin) dan kotak tulis. Tidak ada formulir terpisah.

### 4.2 Profiling (DISEPAKATI, D-004–D-006)
- Setelah pesan pertama, bot menanyakan nama, lalu nama perusahaan, lalu domisili, masing-masing sebagai pesan bot biasa. Teks pertanyaan dari pengaturan admin.
- Perusahaan boleh dikosongkan ("jika ada"). Cara mengosongkannya: tombol cepat "Tidak ada" (U-03, USULAN).
- Selama profiling AI tidak dipanggil.
- Setelah domisili terjawab, pertanyaan pertama otomatis diproses.
- Validasi isian (panjang minimal/maksimal, isian yang jelas bukan nama): BELUM DIPUTUSKAN.

### 4.3 Menjawab dari dokumen (DISEPAKATI, D-018)
- Setiap pertanyaan dikirim ke AI bersama: instruksi sistem, instruksi tambahan dari admin, **seluruh isi semua dokumen RAG**, dan riwayat percakapan sesi itu.
- AI hanya boleh menjawab dari dokumen, dalam Bahasa Indonesia (D-010).
- Cara mengenali jawaban di luar dokumen: penanda tetap dari AI yang diganti server dengan teks "tidak tahu" (U-01, USULAN).
- Apakah jawaban tampil mengalir kata per kata (streaming): BELUM DIPUTUSKAN; dukungan streaming copilotku belum diketahui.
- Berapa banyak riwayat percakapan yang ikut dikirim: BELUM DIPUTUSKAN.

### 4.4 Di luar dokumen dan penguncian (DISEPAKATI, D-007, D-008)
- Pertanyaan di luar dokumen dijawab "tidak tahu" tanpa peringatan sisa kesempatan.
- Hitungan bertambah untuk setiap pertanyaan di luar dokumen dan kembali ke nol bila pertanyaan berikutnya relevan.
- Pada hitungan ke-3 sesi dikunci: pesan penutup (teks dari admin), kotak tulis nonaktif, tidak ada panggilan AI lagi. Apakah pertanyaan ke-3 dijawab "tidak tahu" dulu atau langsung pesan penutup: U-02, USULAN.
- Apakah sapaan/basa-basi dihitung: U-04, USULAN.
- Pengunjung boleh memulai sesi baru dengan profiling ulang.

### 4.5 Kelanjutan sesi (DISEPAKATI, D-009)
- Identitas sesi disimpan di browser; refresh atau kunjungan ulang melanjutkan sesi terakhir, termasuk status terkunci.
- Tombol "Mulai baru" membuka sesi baru (profiling ulang).

### 4.6 Pembatas penyalahgunaan (DISEPAKATI, D-015)
- Batas pesan per menit per IP, panjang pesan maksimal, batas pesan per sesi. Angka diatur di admin; angka bawaan BELUM DIPUTUSKAN.
- Bentuk pesan saat batas tercapai: BELUM DIPUTUSKAN.

## 5. Halaman admin (DISEPAKATI, D-012–D-014)

Masuk dengan satu username/kata sandi dari `.env`. Menu:

| Menu | Isi | Status |
|---|---|---|
| Dashboard | Sesi/pengunjung per hari, sesi selesai profiling, sesi terkunci, pemakaian token | DISEPAKATI (isi); rentang waktu dan bentuk grafik BELUM DIPUTUSKAN |
| Dokumen (RAG) | Unggah DOCX/TXT/MD, daftar dokumen, pratinjau teks (hanya baca), hapus per dokumen. Semua dokumen dipakai bot | DISEPAKATI |
| Pengunjung | Daftar sesi: nama, perusahaan, domisili, waktu, status (profiling/aktif/terkunci); buka transkrip; ekspor CSV | DISEPAKATI |
| Tak terjawab | Daftar pertanyaan yang dijawab "tidak tahu", dengan tautan ke sesinya | DISEPAKATI |
| Pengaturan | Pesan sapaan, teks tiga pertanyaan profiling, pesan penutup, model AI, instruksi tambahan, angka pembatas | DISEPAKATI |

Tidak termasuk (DITUNDA): edit teks dokumen, aktif/nonaktif per dokumen, kotak uji tanya di admin, multi-admin.

Perlu diputuskan: perkiraan ukuran token dokumen ditampilkan di menu Dokumen (USULAN, berguna karena seluruh isi masuk prompt); batas ukuran file unggah (BELUM DIPUTUSKAN).

## 6. Data (ARAH SEMENTARA, belum dikunci ke skema)

- `documents`: nama file, jenis, isi teks hasil ekstraksi, ukuran, waktu unggah.
- `sessions`: id, nama, perusahaan, domisili, status, hitungan di luar dokumen, IP (untuk pembatas), waktu.
- `messages`: sesi, peran (pengunjung/bot), isi, di luar dokumen atau tidak, token masuk/keluar, model, waktu.
- `settings`: pasangan kunci-nilai untuk pengaturan bot.

Lama penyimpanan data pengunjung dan transkrip: BELUM DIPUTUSKAN.

## 7. Nonfungsional

| Hal | Keterangan | Status |
|---|---|---|
| Stack | TypeScript, Hono, Vue 3 + Vite, SQLite `better-sqlite3` | DISEPAKATI (D-020) |
| Detail stack | Node 24, Tailwind + daisyUI, zod, Vitest, struktur seperti asify | ARAH SEMENTARA |
| Deploy | VPS pemilik; cara dan subdomain | DISEPAKATI (VPS, D-022) / BELUM DIPUTUSKAN (cara) |
| Rahasia | API key, base URL, kredensial admin hanya di `.env` | DISEPAKATI |
| Repo publik | Dokumen RAG dan database tidak masuk repo | DISEPAKATI (D-019) |
| Tampilan | Responsif (HP dan laptop), tema terang dan gelap, fokus isian seragam | ARAH SEMENTARA (mengikuti preferensi umum pemilik) |
| Privasi | Tanpa pemberitahuan untuk demo | DISEPAKATI (D-011) |

## 8. Risiko

- **Penyedia AI pihak ketiga** (D-017): domain base URL bukan milik penyedia model; ketersediaan, kebijakan kredit, dan ketentuan layanan bisa berubah. Base URL dan key di `.env` agar mudah dipindah.
- **Biaya token** (D-018): setiap pertanyaan membawa seluruh dokumen. Wajar untuk dokumen < 10 halaman; tidak untuk materi besar.
- **Penentuan "di luar dokumen"** dilakukan AI sendiri, jadi bisa keliru (pertanyaan relevan dianggap di luar, atau sebaliknya). Perlu diuji dengan dokumen akad.
- **Dokumen pribadi di repo publik**: dicegah lewat `.gitignore` (`data/`) dan aturan di `CLAUDE.md`.

## 9. Pertanyaan terbuka

| # | Pertanyaan | Mengapa penting |
|---|---|---|
| Q1 | Model bawaan dan ID model persis di API copilotku | Tanpa ID yang benar API menolak; memengaruhi biaya |
| Q2 | Apakah copilotku mendukung streaming dan prompt caching | Streaming = pengalaman chat; caching = hemat token karena dokumen sama tiap pertanyaan |
| Q3 | U-01 sampai U-05 disetujui? | Menentukan perilaku inti bot dan tampilan |
| Q4 | Angka bawaan pembatas (per menit per IP, panjang pesan, per sesi) | D-015 |
| Q5 | Validasi isian profiling | Kualitas data pengunjung |
| Q6 | Lama penyimpanan data pengunjung | Data pribadi |
| Q7 | Batas ukuran file unggah | Mencegah dokumen terlalu besar masuk prompt |
| Q8 | Cara deploy dan subdomain | D-022 |

## 10. Di luar ruang lingkup demo (DITUNDA)

Widget tertanam, multi-admin, pencarian potongan/embedding, edit dokumen di admin, aktif/nonaktif dokumen, kotak uji tanya, multibahasa, pemberitahuan privasi, notifikasi ke admin, integrasi CRM/WhatsApp.

## 11. Kriteria penerimaan demo (USULAN)

1. Pengunjung menulis pertanyaan di layar awal → bot menanyakan nama, perusahaan, domisili → pertanyaan awal dijawab tanpa diketik ulang.
2. Pertanyaan yang jawabannya ada di dokumen dijawab sesuai dokumen.
3. Pertanyaan di luar dokumen dijawab "tidak tahu"; tiga kali berturut-turut mengunci sesi; satu pertanyaan relevan di antaranya mengembalikan hitungan ke nol.
4. Refresh melanjutkan sesi (termasuk yang terkunci); "Mulai baru" memulai profiling ulang.
5. Admin masuk, mengunggah DOCX, melihat pratinjau, dan jawaban bot berubah mengikuti dokumen.
6. Dashboard, daftar pengunjung + transkrip + CSV, dan daftar tak terjawab menampilkan data sesi di atas.
7. Mengubah teks sapaan/profiling/penutup dan model di Pengaturan langsung berlaku.
8. Pembatas menolak pesan yang melebihi batas.
