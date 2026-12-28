# toskystore — Produksi Multi-File

Website toko digital & Pterodactyl auto-create panel bergaya **Neo-Brutalism Bold Orange** (`#FF5500` / `#0B0B0B` / `#FAF6EE`), siap deploy ke **GitHub + Vercel** dengan dukungan **Supabase Auth** & **QRIS Proxy**.

## Struktur Folder
- `index.html` — Beranda + Intro splash (sekali per sesi, ~3,5 detik) + Flash Sale + **Ulasan Pembeli** (filter per produk)
- `katalog.html` — Katalog produk, pencarian, kategori kustom, rating per produk
- `detail.html` — Detail produk, pilihan **varian** (harga & stok terpisah), dan **Ulasan Produk Ini**
- `panel.html` — Form Create Panel Pterodactyl, popup QRIS terkunci, popup data panel 1× (`Salin Semua`), dan daftar server
- `checkout.html` — Pembayaran QRIS via serverless proxy `/api/trx/*`, klaim stok otomatis / Admin WA
- `riwayat.html` — Riwayat pembelian (`LOG`) per akun + ulasan wajib
- `login.html` — Login & daftar semua akun (terintegrasi Supabase Auth)
- `bio.html` — Halaman bio & tautan resmi **tosky official**
- `admin.html` — Panel Admin/Developer tersembunyi (ketuk logo `toskystore` **5× cepat** atau **`Ctrl + Shift + A`**): CRUD produk, kategori kustom, varian + stok kode asli per baris, pengaturan branding URL (Logo/Hero/Intro/Bio), Flash Sale & Pengumuman, harga panel & fee admin, moderasi ulasan, dan **Export JSON**
- `api/trx/{create,status,cancel}.js` — Proxy Vercel Serverless khusus endpoint **Transaction** (`@dpwoffcPG`)
- `supabase/schema.sql` — Skema tabel database + RLS policies untuk Supabase
- `assets/` — Banner hero (`hero-banner.jpg`), logo ikon (`logo-icon.jpg`), avatar bio (`logo-avatar.jpg`), dan poster intro (`intro-poster.jpg`)

## Cara Deploy ke Vercel
1. Upload seluruh folder ini ke repository **GitHub** (jangan upload file `.env` asli).
2. Import repository ke **Vercel**.
3. Di **Vercel → Settings → Environment Variables**, isi seluruh variabel dari `.env.example` (terutama `PG_BASE_URL`, `PG_API_KEY`, dan sesuaikan `PG_AUTH_MODE` / `PG_AMOUNT_FIELD` bila dibutuhkan gateway).
4. Buat project di **Supabase**, jalankan `supabase/schema.sql` di **SQL Editor**, lalu masukkan `SUPABASE_URL` dan `SUPABASE_ANON_KEY` ke `js/config.js`.
5. Jadikan akun admin kamu punya `role = 'admin'` di tabel `profiles` Supabase (tidak ada password hardcoded di kode frontend).
