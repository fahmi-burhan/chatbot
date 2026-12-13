# Tindak lanjut audit 001 (13/12/2026)

Pemilik memilih memperbaiki semua temuan (1 sampai 5). Laporan scoped: hanya aturan yang tersentuh perbaikan ini.

## Yang diperbaiki

| No | Aturan | Perbaikan | Berkas |
|---|---|---|---|
| 1 | R-02 | Opsi (a) dan (b) sekaligus. Server mengganti tanda pisah panjang di jawaban AI dengan koma, di stream maupun di pesan tersimpan (`tidyDashes`, `dashFilter`); spasi yang terpotong di batas stream disatukan dulu supaya tidak muncul " , ". Instruksi sistem juga mendapat aturan 8 yang melarang tanda itu. Tanda pisah pendek (–) tidak disentuh. | `server/chat.ts`, `tests/chat.test.ts` (3 test baru) |
| 2 | R-31 / R-02 | "Profiling" menjadi "Perkenalan" di lencana status, filter Pengunjung, dan ekspor CSV. Nilai `profiling` di kode dan database tetap. | `StatusBadge.vue`, `AdminVisitors.vue`, `server/admin.ts` |
| 3 | R-15 | Sapaan bawaan menjadi "Apa yang ingin Anda ketahui dari dokumen?", yang menyebut fungsi bot tanpa mengarang isi dokumen. Produksi belum menyimpan sapaan sendiri (dicek baca saja), jadi sapaan baru langsung berlaku. Pemilik tetap bisa menggantinya di Pengaturan. | `server/settings.ts`, `ChatPage.vue` |
| 4 | R-02 | Saat sesi terkunci, placeholder dikosongkan dan baris "Sesi ini sudah ditutup." dihapus; yang tersisa pesan penutup bot dan tombol "Mulai sesi baru". | `ChatPage.vue` |
| 5 | R-20 | Halaman masuk admin menampilkan "Asisten Admin" di samping cap, sama seperti sidebar. | `AdminLogin.vue` |

`DESIGN.md` bagian chat dan teks antarmuka ikut diperbarui.

## Delivery Gate (scoped)

- R-02 PASS: jawaban baru dari AI sungguhan (pertanyaan tentang Pasal 2 dan 3 di dokumen uji yang judulnya memakai "—") tidak memuat "—"; test stream dan pesan tersimpan lulus. Teks antarmuka tetap tanpa tanda pisah panjang.
- R-15 PASS: sapaan menyebut tindakan pengunjung, bukan pembuka umum.
- R-20 PASS: nama produk terbaca di layar pertama admin.
- R-25 PASS: tidak ada warna baru; nama di halaman masuk memakai token `.brand` yang sudah diperiksa.
- R-26 / R-35 PASS (klik di server uji lokal): masuk dengan PIN uji mengarah ke Dashboard; filter Pengunjung berisi "Perkenalan" dan lencana ikut berubah; CSV berisi "Perkenalan" dan tidak berisi "Profiling"; sesi terkunci menampilkan pesan penutup satu kali, kotak tulis nonaktif tanpa placeholder, dan tombol "Mulai sesi baru" yang memulai sesi baru; perkenalan lalu jawaban dengan "Pasal 2" dan "Pasal 3" bergaris emas tanpa "—". Konsol dan log server tanpa galat.
- R-34 PASS: halaman masuk dan sesi terkunci dilihat di tema gelap; tema terang memakai token yang sama dan tidak diubah.
- R-36 / R-38 PASS: tidak ada klaim atau isi baru yang dikarang.
- Untouched blocks (di luar perbaikan ini): Purpose-Gate dan Liveliness tidak berubah dari audit 001.

## Catatan

- Jawaban yang tersimpan sebelum perbaikan ini (di produksi dan di transkrip lama) masih bisa memuat "—"; saringan hanya berlaku untuk jawaban baru.
- Sapaan lama masih tampil di database uji lokal karena di sana pernah disimpan lewat Pengaturan.
