# Kas Serumah

> Manage your money, secure your future, and organize your household.

Aplikasi web keuangan rumah tangga (mobile-first), **sebelumnya bernama HomeBudget**, berdasarkan arsip `HomeBudget-arsip.zip`:
spesifikasi produk & teknis, skema Supabase, dan design system **Kas Serumah Dark**.

| Dokumen | Isi |
|---|---|
| [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) | **Status fitur**, perubahan dari spesifikasi, perubahan skema, riwayat perubahan |
| [`docs/SECURITY.md`](docs/SECURITY.md) | **Keamanan aplikasi**: model ancaman, kontrol, temuan advisor, checklist produksi |
| [`docs/design-system/README.md`](docs/design-system/README.md) | Design system (token v5: Sage spectrum, mode terang, glass, motion) |
| [`docs/homebudget-chat-summary.md`](docs/homebudget-chat-summary.md) | Spesifikasi produk & teknis asli |
| [`docs/homebudget-schema.sql`](docs/homebudget-schema.sql) | Skema database lengkap + perubahan setelah implementasi |

## Status singkat

Tahap **MVP selesai**: auth (email atau username), onboarding household, Home dengan grafik, tambah transaksi,
riwayat + void, rekening (kartu berwarna khas institusi, pilih/tambah institusi, rekonsiliasi), anggaran (aturan
alokasi, grafik anggaran vs realisasi, tutup periode), kategori (ikon & warna), pengaturan (tema gelap/terang), PWA.

Modul V2–V5 (Goals, Loans, Import, Vault, Net Worth, Emergency Fund, Health Score, Bills, Forecast, Assets,
Subscriptions, Reports) sudah ada di database dan tampil di navigasi dengan label **Segera**.
Rincian per fitur: [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md).

## Struktur

```text
homebudget/
├── apps/web/                 # Next.js 16 (App Router, proxy.ts, Server Actions) → Vercel
│   ├── app/                  # PAGES: satu-satunya tempat fetch data
│   ├── components/           # atoms / molecules / organisms / templates (Atomic Design)
│   ├── lib/actions/          # Server Actions: Zod → supabase.rpc(...) → revalidatePath
│   ├── lib/supabase/         # klien server + helper proxy (@supabase/ssr)
│   └── proxy.ts              # refresh sesi + CSP nonce + security headers
├── packages/
│   ├── design-tokens/        # tokens.json (v5) → dist/tokens.css (:root, [data-theme='light'], @theme)
│   └── shared/               # skema Zod, format Rupiah/tanggal, tipe, label (+ tes Vitest)
├── supabase/
│   ├── migrations/           # init (skema arsip) + mvp_support + security_hardening
│   ├── seed/                 # akun demo admin + data contoh
│   └── tests/                # uji PGlite + skenario psql asli
└── docs/                     # spesifikasi, skema, design system, status, keamanan
```

## Menjalankan secara lokal

Prasyarat: Node.js ≥ 20.9 dan pnpm 10 (`npm i -g pnpm`).

### 1. Project Supabase

1. Buat project di [supabase.com](https://supabase.com), region **Southeast Asia (Singapore)**.
2. Jalankan semua migrasi di `supabase/migrations` **berurutan**:
   - **Supabase CLI** (sudah terpasang sebagai dev dependency): `pnpm exec supabase login`,
     `pnpm exec supabase link --project-ref <ref>`, lalu `pnpm exec supabase db push --remote`.
     Tanpa `--remote`, CLI v3 mencoba database lokal (Docker) dan gagal dengan `ECONNREFUSED 127.0.0.1:54322`.
   - Atau **SQL Editor**: tempel isi tiap file migrasi sesuai urutan nama file, lalu Run.
3. *Authentication → URL Configuration*: **Site URL** `http://localhost:3000`, tambahkan
   `http://localhost:3000/auth/confirm` ke **Redirect URLs** (nanti juga domain produksi).
4. Opsional: aktifkan `pg_cron`. Tanpa itu periode anggaran tetap dibuat otomatis lewat `ensure_current_period`.

### 2. Environment

```powershell
Copy-Item apps/web/.env.example apps/web/.env.local
```

Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys).
Jangan pernah memakai secret / service role key di aplikasi web. Selama variabel kosong, aplikasi menampilkan `/setup`.

### 3. Install dan jalankan

```powershell
pnpm install
```

```powershell
pnpm dev
```

Buka http://localhost:3000.

## Perintah

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | Bangun token desain lalu jalankan Next.js dev server |
| `pnpm build` | Build produksi |
| `pnpm typecheck` | TypeScript di semua paket |
| `pnpm test` | Tes unit `packages/shared` + uji database PGlite |
| `pnpm db:test` | Terapkan semua migrasi ke Postgres WASM (PGlite) lalu uji saldo, transfer, alokasi, void, RLS, hak `anon` |
| `pnpm db:push` | Push migrasi ke project Supabase yang di-link |
| `pnpm tokens` | Bangun ulang `tokens.css` setelah mengubah `packages/design-tokens/tokens.json` |
| `pnpm db:types` | Buat `database.types.ts` dari project Supabase yang di-link |

Skenario uji lengkap dari arsip (78 pemeriksaan, `supabase/tests/test_scenario.sql`) butuh `psql`.

## Akun demo (admin)

`supabase/seed/demo-admin.sql` membuat akun **admin** (`admin@homebudget.local`, login cukup dengan username `admin`)
beserta data contoh: 9 rekening, kategori kustom, 4 periode (2 ditutup), aturan alokasi, ±166 transaksi termasuk
transfer, refund, penyesuaian saldo, dan void. Password tidak disimpan di repo:

```powershell
$env:HB_ADMIN_PASSWORD = '<password>'; node supabase/seed/run-demo-admin.mjs --test     # uji di PGlite
$env:HB_ADMIN_PASSWORD = '<password>'; node supabase/seed/run-demo-admin.mjs --remote   # ke project yang di-link
```

Menjalankan ulang aman (data household admin dibuat ulang, akun lain tidak tersentuh). **Hapus atau ganti password
akun ini sebelum produksi**, lihat [`docs/SECURITY.md`](docs/SECURITY.md).

## Video promo

Rekaman otomatis dari aplikasi yang berjalan (Playwright + Chrome, `ffmpeg-static`), dengan data akun demo.
Fitur berlabel "Segera" disembunyikan dan rekaman tidak menyimpan data apa pun.

```powershell
$env:PROMO_AUTH = "$env:TEMP\kas-serumah-sesi.json"; node scripts/promo/login.mjs   # login sendiri di jendela Chrome
node scripts/promo/record-story.mjs   # Instagram Story 1080×1920 → docs/video/kas-serumah-story.mp4
node scripts/promo/record.mjs         # Landscape 1920×1080 → docs/video/kas-serumah-promo.mp4
Remove-Item $env:PROMO_AUTH           # hapus file sesi setelah selesai
```

## Deploy ke Vercel

1. Import repository di Vercel, **Root Directory** = `apps/web`.
2. Build command: `cd ../.. && pnpm build`. Function region: `sin1`.
3. Isi environment variables seperti `.env.local`, dengan `NEXT_PUBLIC_SITE_URL` = domain produksi.
4. Tambahkan `https://<domain>/auth/confirm` ke Redirect URLs Supabase.
5. Ikuti checklist produksi di [`docs/SECURITY.md`](docs/SECURITY.md#6-checklist-sebelum-produksi).

## Prinsip yang dijaga (spesifikasi B7)

- Uang `numeric(18,2)`, tampil sebagai Rupiah tanpa desimal; penjumlahan uang di Postgres (view & RPC).
- Mutasi uang hanya lewat RPC; tabel transaksi & ledger hanya bisa dibaca klien; RLS di semua tabel.
- Transaksi tidak pernah dihapus (void dengan alasan); periode yang ditutup tidak bisa diubah.
- Arah uang tidak pernah hanya warna: pemasukan `+`, pengeluaran `−`, dengan ikon arah.
- Semua warna, ukuran, dan gerak berasal dari `tokens.json`.
