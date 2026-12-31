# Pustaka — Katalog Buku / Koleksi Pribadi

Aplikasi web full-stack untuk mencatat koleksi buku pribadi menggunakan **NestJS**, **pnpm**, dan **Prisma** (**PostgreSQL**).

## Fitur Utama

- **Autentikasi Pengguna (`users`)**: Daftar akun baru, masuk, keluar (session cookie `HttpOnly` bertanda tangan HMAC-SHA256 & password di-hash dengan `scrypt`), lengkap dengan tombol ikon mata untuk tampilkan/sembunyikan password.
- **Manajemen Koleksi (`items`)**: Tambah, edit, dan hapus item dengan field `judul`, `kreator`, `kategori`, `status` (`baca` / `selesai` / `wishlist`), `rating` (1–5 bintang), dan `catatan`.
- **Pencarian Judul & Kreator**: Pencarian real-time dengan debounce (tekan `/` untuk fokus cepat ke kotak pencarian).
- **Filter & Urutkan**: Filter berdasarkan kategori (dinamis sesuai isi koleksi), tab status baca, dan urutan (terbaru, judul A–Z / Z–A, rating tertinggi, terlama).
- **Aksi Cepat di Kartu**: Ubah status baca dan beri rating bintang langsung dari daftar kartu.
- **Ringkasan Statistik**: Total koleksi, jumlah per status, dan rata-rata rating.

## Cara Menjalankan

```bash
# 1. Salin environment variables
cp .env.example .env

# 2. Install dependensi
pnpm install

# 3. Generate Prisma Client & sinkronkan skema DB PostgreSQL
pnpm exec prisma generate
pnpm exec prisma db push

# 4. Jalankan server
pnpm run start:dev   # mode development (auto-reload)
# atau
pnpm start           # jalan biasa tanpa auto-reload
```

> **Opsional (Data Contoh)**: Jika ingin mengisi akun & 12 contoh buku demo, jalankan `pnpm run prisma:seed` (akun: `demo@pustaka.local` / `password123`).

Buka browser di `http://localhost:3000`.

### Build Production

```bash
pnpm run build
pnpm run start:prod
```

## Deploy ke Vercel

1. Siapkan database PostgreSQL cloud (misalnya **Neon** dari tab *Storage* di Vercel, atau **Supabase**).
2. Di **Vercel → Settings → Environment Variables**, tambahkan:
   - `DATABASE_URL` = connection string PostgreSQL (sertakan `?sslmode=require` bila diminta)
   - `SESSION_SECRET` = string acak panjang
   - `NODE_ENV` = `production`
3. Push skema ke database cloud dari lokal:
   ```bash
   DATABASE_URL="postgresql://..." pnpm exec prisma db push
   ```
   *(Di PowerShell: `$env:DATABASE_URL="postgresql://..."; pnpm exec prisma db push`)*
4. Redeploy proyek di Vercel (script `prebuild` otomatis menjalankan `prisma generate` sebelum `nest build`).

## Struktur Database (`prisma/schema.prisma`)

- `users`: `id`, `nama`, `email`, `password_hash`, `created_at`
- `items`: `id`, `user_id`, `judul`, `kreator`, `kategori`, `status`, `rating`, `catatan`, `created_at`, `updated_at`

## Endpoint API

| Method | Path | Keterangan |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Daftar akun baru |
| `POST` | `/api/auth/login` | Masuk & set session cookie |
| `POST` | `/api/auth/logout` | Keluar |
| `GET` | `/api/auth/me` | Profil user aktif |
| `GET` | `/api/items` | Daftar item (`?search=&kategori=&status=&sort=`) |
| `GET` | `/api/items/summary` | Ringkasan jumlah status, rata-rata rating, dan daftar kategori |
| `GET` | `/api/items/:id` | Detail satu item |
| `POST` | `/api/items` | Tambah item baru |
| `PATCH` | `/api/items/:id` | Edit item (termasuk ubah status/rating cepat) |
| `DELETE` | `/api/items/:id` | Hapus item |
