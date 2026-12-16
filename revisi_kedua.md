# GLORIANA --- REVISI: Guest Bebas (maks 20) & Kartu Kamar Tidak Hilang karena Kapasitas

## 0.a Root cause sudah terkonfirmasi (bukan dugaan lagi)

Bug ini sudah dibuktikan lewat screenshot nyata: saat jumlah tamu diisi
17, halaman "Select Your Accommodations" menampilkan pesan *"Nggak ada
kamar yang tersedia untuk tanggal dan jumlah tamu ini"* --- padahal
seharusnya semua tipe kamar tetap tampil (bisa ditandai Sold Out kalau
stoknya habis, tapi tidak boleh hilang total).

Penyebabnya sudah ditelusuri sampai ke satu baris spesifik:

- File: `backend/app.py`
- Fungsi: `api_ketersediaan` (handler untuk `GET /api/rooms/availability`)
- Baris kondisi `WHERE` yang jadi masalah:
  `WHERE LOWER(r.status) = 'tersedia' AND r.kapasitas >= %s`
  dengan parameter `%s` di sini adalah jumlah tamu (`tamu`).
- Kapasitas per kamar terbesar di data saat ini cuma 6 (Presidential).
  Begitu tamu diisi 17 (lebih besar dari kapasitas kamar mana pun),
  kondisi `r.kapasitas >= 17` tidak pernah terpenuhi oleh baris
  manapun di tabel `rooms`, sehingga query mengembalikan nol baris ---
  persis seperti yang terlihat di screenshot: daftar kamar kosong total.
- Sudah dicek juga: endpoint `POST /api/bookings` (`api_buat_booking`)
  **tidak** punya kondisi `kapasitas` di `WHERE`-nya, jadi logika
  pembuatan booking sudah benar (validasi kapasitas gabungan, bukan
  per kamar). Masalahnya murni di endpoint `GET /api/rooms/availability`.
- Sudah dicek juga di sisi frontend (`bookingservice.js`,
  `booking_alur.jsx`, `booking_rooms.jsx`): tidak ada filter kapasitas
  tambahan di sana. Frontend cuma merender apa pun yang dikembalikan
  backend, jadi frontend tidak perlu diubah --- cukup baris SQL di atas.

Karena root cause sudah jelas dan sempit (satu kondisi di satu query),
langkah audit di bagian 0 di bawah ini fungsinya sekarang adalah untuk
**verifikasi ulang** sebelum mengedit (memastikan baris itu masih ada
persis seperti ini di workspace yang sedang terbuka, karena kode bisa
saja sudah berubah sejak snapshot ini dibuat), bukan untuk mencari dari
nol lagi.

## 0. Wajib dibaca dan dijalankan lebih dulu: AUDIT, jangan langsung edit

Sebelum mengubah satu baris kode pun, lakukan audit/penelaahan dulu di
workspace yang sedang terbuka (bukan asumsi dari dokumen ini). Tujuannya
supaya kamu tidak memperbaiki sesuatu yang ternyata sudah benar, atau
melewatkan tempat lain yang punya masalah serupa.

Langkah audit yang harus dilakukan, urut:

1.  Buka `backend/app.py`, cari endpoint `GET /api/rooms/availability`
    (fungsi kira-kira bernama `api_ketersediaan`). Baca query SQL-nya
    baris per baris. Catat semua kondisi di `WHERE`.
2.  Khusus cek apakah ada kondisi yang membandingkan `r.kapasitas`
    dengan jumlah tamu (`guests`/`tamu`) di query tersebut. Kalau ada,
    ini dugaan bug utamanya: kondisi itu membuat tipe kamar yang
    kapasitas per-unitnya lebih kecil dari jumlah tamu **hilang total**
    dari hasil query, bukan cuma ditandai Sold Out.
3.  Konfirmasi dugaan itu dengan menelusuri alur datanya sampai ke
    frontend: cari pemanggil endpoint ini di
    `frontend/src/data/bookingservice.js`, lalu cari di mana hasilnya
    dipakai untuk merender daftar kamar di langkah pemilihan kamar
    (kemungkinan di `frontend/src/components/booking/booking_rooms.jsx`
    dan `booking_alur.jsx`). Pastikan tidak ada filter kapasitas
    tambahan di sisi frontend juga (misalnya kamar difilter lagi
    berdasarkan `room.capacity < guests` sebelum dirender).
4.  Bandingkan dengan endpoint `POST /api/bookings` (fungsi kira-kira
    bernama `api_buat_booking`), yang memvalidasi kapasitas gabungan
    semua kamar yang dipilih terhadap jumlah tamu. Pastikan logika di
    endpoint ini **sudah benar** (validasi berbasis kapasitas gabungan,
    bukan kapasitas per kamar) --- kalau sudah benar, jangan diubah,
    cukup jadi acuan pola yang benar.
5.  Cek juga validasi jumlah tamu itu sendiri (kemungkinan fungsi
    `cek_tamu`): pastikan batas atasnya memang 20 dan tidak ada batas
    bawah/aturan lain yang membatasi kombinasi tamu-kamar selain
    `1 <= tamu <= 20`.
6.  Tulis ringkasan temuan audit secara singkat sebelum mulai mengedit:
    apakah bug yang diduga di atas benar-benar ada, di baris berapa,
    dan bagian lain mana (kalau ada) yang terdampak logika yang sama.
    Kalau ternyata dugaan di atas salah atau sudah tidak relevan dengan
    kode saat ini, **laporkan itu** dan jangan memaksakan perubahan
    yang tidak perlu.

Baru setelah audit ini selesai dan temuannya dikonfirmasi, lanjut ke
bagian di bawah.

## 1. Konteks masalah

Saat ini, saat pengguna memasukkan jumlah tamu di halaman booking,
tipe kamar yang kapasitas **per unit/kamarnya** lebih kecil dari jumlah
tamu akan hilang sama sekali dari daftar pilihan kamar. Ini salah,
karena sistem sudah mendukung multi-kamar dan multi-tipe dalam satu
transaksi (lihat revisi sebelumnya): seharusnya kapasitas yang
divalidasi adalah **kapasitas gabungan dari semua kamar yang dipilih**,
bukan kapasitas satu kamar dibandingkan langsung dengan jumlah tamu.

Contoh yang harus tetap valid: 5 tamu, dan pengguna memilih 3 kamar
Standard berkapasitas 2 orang per kamar (kapasitas gabungan 6). Tipe
Standard harus tetap muncul di daftar pilihan kamar untuk 5 tamu,
walaupun kapasitas satu kamar Standard (2) lebih kecil dari 5.

## 2. Yang diminta

1.  Input jumlah tamu tetap bebas diisi pengguna, dengan satu-satunya
    batas adalah maksimum 20 orang (dan minimum 1). Tidak perlu ada
    aturan tambahan yang mengaitkan jumlah tamu dengan kapasitas kamar
    tertentu di titik input ini.
2.  Di halaman pemilihan kamar (Select Accommodations), **semua tipe
    kamar aktif tetap ditampilkan** terlepas dari perbandingan
    kapasitas-per-kamar vs jumlah tamu. Kartu kamar hanya boleh:
    - ditandai **Sold Out** kalau stok tersedianya (`availableStock`)
      untuk tanggal yang dipilih memang 0, atau
    - tetap bisa dipilih (dengan kontrol qty) kalau stoknya masih ada,
      berapa pun kapasitas per unitnya dibanding jumlah tamu.
3.  Validasi "kapasitas gabungan kamar yang dipilih harus mencukupi
    jumlah tamu" tetap jalan seperti sekarang, tapi **hanya di tahap
    setelah pengguna memilih kombinasi kamar** (tombol Continue/saat
    submit booking) --- bukan dengan menyembunyikan tipe kamar di awal.
4.  Jangan mengubah perilaku yang sudah benar: validasi kapasitas
    gabungan di `POST /api/bookings`, locking `FOR UPDATE`, perhitungan
    overlap tanggal, serta logika Sold Out berbasis stok yang sudah ada
    di `booking_rooms.jsx`. Perubahan ini harus sekecil dan seminimal
    mungkin (surgical fix), tidak merombak struktur yang sudah berjalan.

## 3. Yang tidak boleh berubah

- Batas maksimum tamu tetap 20.
- Validasi check-in tidak boleh tanggal lampau, check-out harus setelah
  check-in.
- Perhitungan ketersediaan berbasis overlap tanggal dan status booking
  aktif (`menunggu pembayaran`, `menunggu verifikasi`, `lunas`).
- Semua fitur dari revisi-revisi sebelumnya (multi-room booking, role
  Owner, konfirmasi pembayaran, Ratings, pagination, forgot password)
  tidak boleh ikut berubah atau rusak karena perbaikan ini.

## 4. Setelah perbaikan: verifikasi dengan skenario berikut

Sebelum menyatakan selesai, jalankan/telusuri (manual atau dengan tes)
skenario-skenario ini dan laporkan hasilnya:

1.  Tamu = 17 (reproduksi kasus dari screenshot pengguna): pastikan
    daftar kamar **tidak lagi kosong total** --- semua tipe kamar aktif
    tetap tampil, dengan Sold Out hanya untuk tipe yang stoknya memang
    habis di tanggal tersebut. Pengguna harus bisa menyusun kombinasi
    kamar (misalnya banyak kamar kapasitas kecil sekaligus, atau
    campuran tipe) sampai kapasitas gabungan >= 17 baru tombol
    Continue aktif.
2.  Tamu = 20, cek input masih bisa diisi 20 dan tidak bisa lebih.
3.  Tamu = 5, tanggal apa saja yang masih longgar stoknya: pastikan
    tipe kamar berkapasitas 2 (mis. Standard) **tetap muncul** di
    daftar, bisa dipilih qty sampai 3+ kamar, dan Continue baru aktif
    kalau kapasitas gabungan (qty x kapasitas) sudah >= 5.
4.  Tamu = 5, tipe kamar berkapasitas 2 tapi stok tersedianya untuk
    tanggal itu memang 0: pastikan tipe itu tetap tampil sebagai kartu,
    dengan badge **Sold Out**, bukan hilang dari daftar.
5.  Tamu = 5, kombinasi kamar dengan kapasitas gabungan hanya 4: submit
    booking tetap ditolak (pesan error kapasitas tidak cukup), sama
    seperti sebelumnya.
6.  Pastikan tipe kamar dengan kapasitas besar (misalnya Presidential,
    kapasitas 6) tidak terdampak perubahan ini dan tetap berfungsi
    normal untuk tamu sedikit maupun banyak.

Laporkan hasil audit awal, file dan baris yang diubah, serta hasil
verifikasi skenario di atas sebagai bagian dari jawaban akhir.
