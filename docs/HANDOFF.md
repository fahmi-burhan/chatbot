# HANDOFF — chatbot

Posisi proyek untuk sesi berikutnya (dimuat otomatis lewat `CLAUDE.md`). Perbarui di akhir setiap sesi.

## Posisi (2026-12-11)

- Versi demo selesai dan berjalan di https://chat.namla.id (port 3500, pm2 + Caddy, D-035). Detail host di `CLAUDE.local.md` (tidak di-commit).
- Keputusan D-001–D-038 di `docs/DECISIONS.md`; PRD v0.2.
- Server (`server/`): profiling teks tetap, pertanyaan awal ditahan lalu dijawab, penanda `[[DILUAR]]`, kunci setelah 3x berturut-turut, pembatas (per IP, panjang, per sesi), hapus otomatis 180 hari, PIN admin dengan kunci 15 menit, saldo copilotku, streaming SSE.
- Client (`client/`): halaman chat pengunjung (tema terang/gelap, lanjut sesi dari localStorage, "Mulai baru"), admin: Dashboard (ubin + grafik + saldo), Dokumen, Pengunjung (+ transkrip, CSV), Tak terjawab, Pengaturan.
- Uji otomatis: 26 test Vitest (AI tiruan) dan type-check lulus.
- Diuji di browser bawaan (lokal, AI sungguhan GPT-6.2 Astra, dokumen akad rekaan): profiling → jawaban pertanyaan awal, basa-basi tidak dihitung, "tidak tahu", hitungan kembali nol setelah pertanyaan relevan, terkunci pada pertanyaan ketiga dan tetap terkunci setelah muat ulang; masuk admin (PIN salah/benar), unggah dokumen, transkrip (Esc mengembalikan fokus), Pengaturan (galat wajib isi dan galat server, fokus ke isian galat, galat hilang saat diketik, tema terang dan gelap, Tab ke tombol); lebar HP 375 px untuk chat dan admin.
- HP: tinggi chat mengikuti `visualViewport` (`client/src/viewport.ts`) agar kepala chat tetap terlihat saat keyboard terbuka; isian 16px di layar sempit (cegah zoom iOS). Menu admin di HP berupa sidebar laci dari kiri (tombol menu, Esc/klik luar menutup). Diuji dengan memendekkan layar di browser bawaan; keyboard HP sungguhan belum diuji.
- Dokumen akad pemilik ada sebagai Markdown di `docs/` dan diabaikan lewat `.git/info/exclude` (lokal, tidak di-commit); DOCX aslinya sudah dihapus.
- Diuji di produksi dengan akad asli: pembagian keuntungan (Pasal 7), pihak wafat (Pasal 14), dan pertanyaan di luar dokumen → "tidak tahu"; sesi uji dihapus setelahnya.
- Diuji di produksi: HTTPS, `/api/health`, header keamanan, alur profiling lewat SSE (tanpa dokumen, tanpa panggilan AI).

## Menunggu pemilik

1. Akad sudah diunggah ke produksi (2026-12-11, ±3.226 token per pertanyaan) apa adanya, termasuk alamat dan No. HP para pihak, atas pilihan pemilik. Coba sendiri dari HP, termasuk keyboard.
2. Q9–Q11 di PRD §9: izin pemakaian publik menurut syarat layanan copilotku (sebaiknya ditanyakan tertulis), Mode Hemat, jenis "materi" berikutnya.
3. D-038 (saldo di dashboard) masih ARAH SEMENTARA.

## Belum diuji

- Perilaku saat saldo copilotku habis (402) hanya diuji dengan AI tiruan.
- Lockout PIN 15 menit hanya diuji lewat test otomatis.

## Langkah berikutnya

Perbaikan sesuai masukan pemilik setelah mencoba demo. Deploy ulang: commit + push, lalu `ssh advan@vps '~/bin/deploy-app chatbot'`.
