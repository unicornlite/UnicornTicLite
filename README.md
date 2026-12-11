# UnicornTicLite

UnicornTicLite adalah layanan web untuk menyiapkan struktur file MP4 dan
memeriksa analitik video TikTok publik. Antarmuka tersedia dalam Bahasa
Indonesia dan Inggris.

Persiapan video menggunakan inti Rust yang dikompilasi ke WebAssembly dan
berjalan sepenuhnya di browser. Video tidak diunggah ke server. Analitik
menggunakan fungsi server yang hanya menerima tautan atau ID video publik.

## Siapkan Video

Tersedia dua metode:

- **Akses Cepat** menempatkan metadata di awal file, menyeragamkan timescale
  ke 1000, dan membersihkan metadata tambahan. Pada audio AAC yang didukung,
  sekitar 0,1 detik terakhir dibuat senyap.
- **Audio Asli** menempatkan metadata di akhir file, mempertahankan timescale
  asli, membersihkan metadata tambahan, dan tidak mengubah audio.

Kedua metode mempertahankan frame video, resolusi, codec, FPS, dan bitrate
media. Fragmented MP4 serta file yang rusak ditolak dengan pesan yang jelas.
Batas ukuran file adalah 256 MB karena seluruh file diproses dalam memori
browser.

Siapkan Video bukan peningkat kualitas gambar. Metode ini tidak menaikkan
resolusi, menambah frame, atau mempertajam video. TikTok tetap memproses
setiap unggahan sesuai kebijakannya, sehingga hasil tanpa kompresi atau
kualitas tertentu tidak dapat dijamin. Pengunggahan dilakukan secara manual
melalui TikTok Studio.

## Jernihkan Video

Penjernihan video pendek yang berjalan sepenuhnya di HP atau PC pengguna.
Video tidak diunggah ke server. Tiga pilihan hasil: **Lebih Jernih**
(menajamkan detail), **Kurangi Burik** (menghaluskan bintik dan bekas
kompresi), dan **Video Gelap** (mengangkat bagian gelap). Ukuran hasil
asli (maksimal 1080p), 720p, atau 1080p. Batas 60 detik dan 200 MB, ada
progres dan tombol batal, suara asli disalin apa adanya, hasil MP4 H.264.

Ini penyaringan gambar biasa di GPU browser (WebGL2), bukan kecerdasan
buatan: detail yang sudah hilang tidak bisa diciptakan kembali, gerakan
tidak dibuat lebih mulus, dan hasil paling tinggi 60 FPS. Butuh browser
modern dengan WebCodecs, misalnya Chrome terbaru. Pembacaan dan penulisan
file memakai Mediabunny 1.66.7 (MPL-2.0) tanpa perubahan, dimuat hanya
saat fitur ini dipakai; lisensinya ada di `site/mediabunny-LICENSE.txt`.

## AI Video dan Foto

Penjernih dan pembesar gambar dengan model AI sungguhan yang berjalan di HP
atau PC pengguna. Video dan foto tidak dikirim ke server. Pilihan **Cepat**
memakai PULSE 2x (MIT), sedangkan **Kualitas Terbaik** memakai Real-ESRGAN
general x4 v3 (BSD-3-Clause). Keduanya dijalankan ONNX Runtime Web 1.23.2
(MIT), memakai kartu grafis bila browser mendukungnya dan prosesor sebagai
cadangan. Runtime dan model hanya diunduh saat fitur dipakai; hash model
diperiksa sebelum dijalankan. Sumber dan lisensi lengkap ada di
`site/ai/LICENSES.txt`.

Hasil bisa 720p, 1080p, atau dua kali ukuran asli dengan batas aman. Video
MP4 atau MOV dibatasi 60 detik dan 200 MB, diproses satu gambar demi satu
gambar dan per bagian, suara asli dibawa, lalu ditulis sebagai MP4. Foto JPG,
PNG, atau WebP dibatasi 25 MB, ditampilkan sebelum dan sesudah, lalu diunduh
sebagai PNG. Ada progres dan tombol batal.

Antarmuka memberi peringatan bahwa proses AI berat: perangkat lemah tetap
boleh mencoba, tetapi bisa sangat lama, panas, atau kehabisan memori. AI
menebak detail dan hasil video per gambar bisa sedikit berkedip. Gerakan tidak
dibuat lebih mulus dan FPS tidak dinaikkan; video di atas 60 FPS hasilnya
paling tinggi 60 FPS.

## Alat Video

Cek video sebelum upload, buat cover dari beberapa gambar video, ubah ke
9:16 dengan potong tengah atau latar buram, potong awal dan akhir, jernihkan
suara secara sederhana, dan buat pilihan caption serta hashtag dari topik yang
ditulis pengguna. Video diproses di perangkat pengguna. Caption tidak menonton
isi video. Bila Chrome tidak bisa menulis suara AAC, penolong resmi
@mediabunny/aac-encoder 1.66.7 dimuat saat dibutuhkan; lisensinya ada di
`site/mediabunny-aac-LICENSE.txt`.

Analitik juga bisa membandingkan dua video publik dari ukuran gambar, FPS,
data per detik, dan angka publik. Tayangan tidak dipakai sebagai bukti kualitas.
Analitik akun tidak dipasang karena sumber publik tanpa kunci yang sekarang
dipakai tidak mendokumentasikan data profil dan daftar video untuk pemakaian
seperti ini.

## Lihat Analitik

Pengguna dapat memasukkan tautan atau ID video TikTok publik untuk melihat
informasi video, kreator, musik, statistik publik, dan kualitas file yang
disajikan. Informasi, statistik, musik, dan ukuran varian disediakan oleh
TikWM. Codec, resolusi, FPS, dan jumlah frame dibaca dari header MP4 apabila
tersedia. Estimasi bitrate dihitung dari ukuran file dibagi durasi dan bukan
data resmi TikTok.

Hasil utama mengikuti urutan sederhana dengan ikon garis: kreator dan
tanggal, keterangan, musik, Statistik, Informasi (ID, sumber unggahan,
wilayah, shadow ban), lalu Kualitas terbaik yang benar-benar terbaca dari
header. Sumber unggahan tidak dikirim penyedia, jadi ditampilkan tidak
tersedia. Data lengkap tetap ada dalam kelompok yang bisa dibuka, dan kode
penyedia yang artinya tidak didokumentasikan hanya ada di Detail Lanjutan.
Shadow ban ditulis tidak terdeteksi hanya bila pemeriksaan data publik
normal, dengan catatan bahwa itu bukan status resmi TikTok; bila bukti
kurang, tidak dapat dipastikan. Jumlah tayangan tidak pernah dipakai
sebagai vonis.

Tautan tidak disimpan. Hasil dapat disimpan sementara dalam cache hingga lima
menit. Video privat tidak dapat dianalisis, dan layanan ini tidak membuat
kesimpulan mengenai status akun. Field yang ditampilkan mencakup ID, wilayah,
kreator, musik, statistik, rasio hasil perhitungan, field status eksplisit
penyedia, dan detail header tiap varian apabila tersedia. Penyedia tidak
mengembalikan status shadow ban atau visibilitas langsung, sehingga UI
menyatakan status pembatasan tidak dapat dipastikan dan hanya menampilkan
observasi akses publik, varian, statistik, serta keterbacaan header.

## Ekstensi Chrome pribadi

Folder `extension/` lokal berisi ekstensi Chrome pribadi dan tidak disertakan di repo publik. Ekstensi ini dibuat untuk halaman unggah TikTok
Studio. Tombol ekstensi membuka panel di atas Studio; video diproses lokal
dengan metode Siapkan Video yang sama, lalu hasilnya dimasukkan ke tempat
unggah. Keterangan pilihan pengguna dapat disimpan di Chrome dan diisi
otomatis bila kolomnya ditemukan, tanpa menimpa keterangan lama kecuali
pilihan timpa dicentang. Tidak ada mention bawaan, pembacaan data akun,
perubahan permintaan TikTok, atau posting otomatis. Tulisan @username
mungkin masih perlu dipilih dari saran TikTok supaya menjadi mention resmi.
Cara pasang ada di `extension/CARA-PASANG.txt`.

## Pengembangan

Butuh Rust dan target WebAssembly:

    rustup target add wasm32-unknown-unknown
    ./build.sh

Hasil build tersedia di `site/core.wasm`. Pengujian:

    cargo test --manifest-path core/Cargo.toml
    node tests/analitik.test.cjs
    node tests/i18n.test.cjs
    node tests/wasm-abi.mjs input.mp4 output.mp4

Inti Rust tidak menggunakan dependency eksternal atau wasm-bindgen. Antarmuka
WebAssembly manual tersedia di `core/src/lib.rs`.
