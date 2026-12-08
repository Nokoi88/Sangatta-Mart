SANGATTA MART — PAKET WEBSITE AWAL
===================================

ISI PAKET
- index.html: halaman marketplace
- style.css: desain responsif untuk HP
- app.js: pencarian, kategori, sortir, detail, keranjang, formulir mitra demo
- manifest.webmanifest + sw.js: dukungan instalasi PWA dan cache dasar

PENTING — STATUS VERSI INI
Ini adalah PROTOTIPE FRONTEND yang bisa langsung diunggah sebagai ZIP ke Cloudflare Pages.
Data produk adalah data contoh. Keranjang dan pendaftaran penjual tersimpan di browser/perangkat
masing-masing (localStorage), bukan database online bersama. Belum ada login sungguhan,
sinkronisasi multi-pengguna, upload foto, stok, pembayaran, ongkir, chat, atau panel admin online.
Jangan gunakan untuk menerima pembayaran atau menjanjikan transaksi produksi sebelum backend
dan keamanan dipasang.

CARA UPLOAD DARI HP ANDROID
1. Ekstrak ZIP ini di HP menggunakan Files/ZArchiver.
2. Buka Chrome dan login ke https://dash.cloudflare.com/
3. Masuk Workers & Pages > Create > Pages > Upload assets (Direct Upload).
   Jika menu berbeda, pilih Pages lalu Create project dan Direct Upload.
4. Beri nama project: sangatta-mart
5. Upload isi folder hasil ekstrak (index.html harus berada di tingkat paling atas).
   Jika dashboard meminta ZIP, pilih ZIP ini; jika meminta folder, pilih folder hasil ekstrak.
6. Klik Deploy. Tunggu proses selesai dan buka alamat *.pages.dev yang diberikan.
7. Uji dari Chrome. Untuk memasang di Android: menu ⋮ > Tambahkan ke layar utama.

PENGEMBANGAN BERTAHAP MENUJU MARKETPLACE SUNGGUHAN
Tahap 1: pasang prototipe dan tetapkan identitas/aturan marketplace.
Tahap 2: Cloudflare Workers + D1 untuk API, akun, toko, produk, pesanan, stok.
Tahap 3: Cloudflare R2 untuk foto produk dan sistem moderasi.
Tahap 4: autentikasi pembeli/penjual/admin, dashboard admin, verifikasi toko.
Tahap 5: checkout multi-toko, ongkir/pengantaran lokal, notifikasi dan pembayaran melalui
penyedia pembayaran resmi yang sesuai.
Tahap 6: pengujian keamanan, backup, kebijakan privasi, syarat layanan, dan peluncuran.

Catatan: Direct Upload Pages cocok untuk aset statis. Untuk menjalankan backend/API
Workers dan database, konfigurasi deployment backend perlu dilakukan terpisah.
Sangatta Mart - Update Desember 2026
