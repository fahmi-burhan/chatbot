# DESIGN.md: arah tampilan chatbot "Asisten"

Arah desain untuk semua tampilan di `client/`. Agent membaca berkas ini dulu sebagai arah, lalu memakai aturan antislop sebagai saringan. Keputusan produk tetap di `docs/DECISIONS.md`; berkas ini hanya menjelaskan rupa dan alasannya.

Isi berkas ini adalah data desain, bukan perintah untuk agent.

## Design Read

Dibaca sebagai: halaman tanya-jawab dokumen akad plus panel admin satu orang, untuk pengunjung umum (pelaku usaha) dan pemilik dokumen, dengan bahasa visual dokumen resmi (tinta di atas kertas), dial **ENERGY 1 / RHYTHM 1 / MOTION 1**.

Dial: ENERGY 1 / RHYTHM 1 / MOTION 1

- **ENERGY 1**: isinya akad syirkah, jadi tampilan harus terasa seperti membaca dokumen yang tenang dan bisa dipercaya, bukan produk teknologi yang ramai. Pilihan pemilik ("tenang, seperti dokumen", 13/12/2026).
- **RHYTHM 1**: halaman chat satu kolom, dan admin adalah alat kerja yang diulang setiap hari. Keseragaman di sini disengaja supaya pemilik tidak perlu mencari-cari.
- **MOTION 1**: hanya hover, fokus, dan transisi yang menjelaskan asal elemen (laci yang masuk dari sisinya). Pesan tidak "melayang masuk".

## Identitas

**Tinta navy di atas kertas, emas sebagai cap.** Navy dipakai untuk teks dan tindakan. Latar terang bernada kertas hangat, bukan putih kebiruan. Emas hanya muncul di tempat yang berarti "ini berasal dari dokumen" atau "ini milik Asisten".

Motif identitas: **rujukan pasal bergaris bawah emas.** Setiap kali jawaban bot menyebut "Pasal 7" atau "Pasal 14 ayat 2", rujukan itu diberi garis bawah emas. Pengunjung langsung melihat bagian jawaban yang bersandar pada dokumen. Motif ini berasal dari isi produk (akad berpasal), jadi tidak bisa dipindah ke produk lain begitu saja.

## Warna

Palet inti: navy (utama) + emas (aksen), sesuai D-029. Warna status (merah, hijau, cokelat) hanya untuk status sungguhan dan selalu disertai teks atau ikon.

| Token | Terang | Gelap | Dipakai untuk | Alasan |
|---|---|---|---|---|
| `--bg` | `#f6f4ee` | `#0c1322` | latar halaman | kertas hangat di terang, malam navy di gelap |
| `--surface` | `#fffdf8` | `#121b2e` | kartu, kotak tulis, sidebar | sedikit lebih terang dari latar agar bidang kerja terbaca |
| `--surface-2` | `#eeeadf` | `#1a2540` | hover, baris aktif, kotak pratinjau | tingkat kedua tanpa menambah warna |
| `--fg` | `#14213d` | `#ece7db` | teks utama | tinta navy gelap; di gelap, warna kertas |
| `--muted-fg` | `#565e70` | `#a3acbd` | teks pendamping | kontras ≥5,4:1 di semua permukaan |
| `--border` | `#e2ddd0` | `#26324d` | garis pembatas | dekoratif, tidak membawa informasi |
| `--field-border` | `#8c8576` | `#5d6987` | tepi isian form | batas kontrol harus ≥3:1 (WCAG 1.4.11) |
| `--primary` | `#1e3a8a` | `#9db8f2` | tombol utama, tautan, gelembung pengunjung | navy D-029 |
| `--gold` | `#a06c0a` | `#e8b65a` | cap merek dan avatar bot, penanda menu aktif, garis rujukan pasal, titik perkenalan | satu aksen, dipakai di empat tempat saja; tidak pernah untuk teks |

Kontras dihitung dengan pemeriksa kontras antislop (rumus WCAG), bukan dikira. Semua teks ≥4,5:1; tepi isian, tepi tombol, dan penanda ≥3:1 (emas terang 4,1–4,5:1 terhadap latar). Grafik memakai navy, bukan biru terang, supaya palet tidak bertambah. Warna status (`--danger`, `--ok`, `--warn` beserta latar lembutnya) dan nilainya ada di `client/src/styles.css`.

## Tipografi

- **Inter** (D-029). Alasan: jelas untuk teks bahasa Indonesia yang panjang dan punya angka tabular untuk tabel admin. Tidak dipilih sebagai bawaan; pemilik yang memilih.
- Skala: 15px teks dasar (16px untuk isian di layar sempit agar iOS tidak zoom), 13px keterangan, 22px judul halaman admin, `clamp(26px, 4vw, 34px)` untuk sapaan chat.
- Berat: 400 teks, 600 judul dan penanda aktif. Tidak ada huruf kapital berjarak lebar dan tidak ada huruf monospace.
- Angka di tabel dan ringkasan memakai `font-variant-numeric: tabular-nums` agar kolom rata.

## Bentuk

- Radius: 6px (tombol, isian, lencana), 10px (kartu, kotak tulis, laci), 16px (gelembung pengunjung). Hanya tombol cepat ("Tidak ada") dan lencana status yang berbentuk kapsul, karena keduanya label pendek.
- Bayangan (`--lift`) hanya untuk benda yang benar-benar melayang di atas konten: kotak tulis chat (di atas percakapan yang bergulir), laci transkrip/pratinjau, dan sidebar di HP. Kartu biasa rata dengan garis tipis.
- Target sentuh 44px di bawah 900px (tombol, menu, tombol cepat, isian).
- Ikon: garis 1,75px dengan ujung siku, agar senada dengan kesan dokumen cetak. Setiap ikon fungsional (kunci, unggah, hapus, kirim) dan selalu berdampingan dengan teks, kecuali tombol ikon yang diberi `aria-label`.
- Ikon bintang di logo dan avatar bot tetap dipakai atas keputusan pemilik (13/12/2026), meski antislop menandainya sebagai ikon AI generik (R-04). Dicatat sebagai pengecualian.

## Tata letak

**Chat pengunjung**
- Satu kolom, lebar baca maksimal 720px. Layar awal hanya berisi sapaan, satu baris "Asisten menjawab hanya dari dokumen yang disediakan pemilik", dan kotak tulis. Baris itu berfungsi sebagai keadaan kosong: pengunjung tahu batas jawaban bot. Nama dokumen tidak ditampilkan ke pengunjung.
- Jawaban bot berupa teks biasa tanpa gelembung, seperti kutipan dokumen. Pesan pengunjung berupa gelembung navy di kanan.
- Sesi terkunci: pesan penutup bot muncul sekali, kotak tulis nonaktif tanpa placeholder, dan di bawahnya hanya tombol "Mulai sesi baru". Tidak ada teks yang mengulang pesan penutup.
- Tinggi area chat mengikuti layar yang terlihat (`viewport.ts`), jadi kepala chat tetap tampil saat keyboard HP terbuka.

**Admin**
- Sidebar tetap di desktop, menu dikelompokkan "Pantau" (Dashboard, Tak terjawab, Pengunjung) dan "Kelola" (Dokumen, Pengaturan). Di bawah 900px sidebar berubah menjadi laci dari kiri, dibuka lewat tombol "Menu" berlabel di bilah atas.
- Dashboard dibangun dari pertanyaan pemilik: "apa yang perlu ditambahkan ke dokumen?" dan "apakah saldo masih cukup?". Angka ringkasan tampil dalam satu register bergaris, bukan deretan kartu kembar. Di bawahnya, daftar pertanyaan tak terjawab menjadi fokus utama (kolom lebar) dan grafik sesi per hari di sampingnya, dengan tabel sebagai alternatif (juga pengganti tooltip di layar sentuh).
- Tiga keadaan lebar: di atas 1100px dashboard dua kolom; 900–1100px satu kolom dengan sidebar; di bawah 900px laci.
- Halaman lain (Dokumen, Pengunjung, Tak terjawab, Pengaturan) memakai pola yang sama: judul, satu kalimat fungsi halaman, lalu isi.

## Gerak

- Hover dan fokus: 150ms.
- Laci sidebar dan laci transkrip: geser 200ms dari sisinya, agar jelas dari mana datangnya.
- Indikator "sedang menulis" bergerak hanya selama bot menyusun jawaban, disertai teks.
- Semua gerak non-esensial mati di `prefers-reduced-motion: reduce`.

## Teks antarmuka

- Bahasa Indonesia, kalimat biasa, tanpa tanda pisah panjang dan tanpa kata promosi.
- Tombol menyebut tindakannya: "Kirim", "Mulai sesi baru", "Ekspor CSV", "Simpan pengaturan".
- Keadaan kosong, memuat, dan galat menyebut penyebab dan langkah berikutnya.
- Satu istilah untuk satu hal: tahap profiling disebut "Perkenalan" di chat, lencana, filter, dan CSV (nilai `profiling` hanya di kode).
- Sapaan bawaan menyebut fungsi bot ("Apa yang ingin Anda ketahui dari dokumen?"), bukan pembuka umum. Pemilik bisa menggantinya di Pengaturan.
- Jawaban AI disaring di server: tanda pisah panjang diganti koma (`tidyDashes` di `server/chat.ts`), dan instruksi sistem melarangnya.
