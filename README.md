# HomeBudget

> Manage your money, secure your future, and organize your household.

Aplikasi web keuangan rumah tangga (mobile-first) berdasarkan arsip `HomeBudget-arsip.zip`:
spesifikasi produk & teknis, skema Supabase, dan design system **HomeBudget Dark**.
Arsip aslinya ada di [`docs/`](docs/).

Yang sudah dibangun adalah **tahap MVP** dari roadmap (spesifikasi bagian E):

| Modul | Rute | Isi |
|---|---|---|
| Auth | `/login`, `/register`, `/reset` | Email + password, reset password, Turnstile opsional |
| Onboarding | `/onboarding` | Buat household, kategori bawaan dibuat otomatis |
| Home | `/h/[hid]` | Total saldo rekening, ringkasan periode, rekening, anggaran, transaksi terbaru |
| Tambah transaksi | `/h/[hid]/add` (+ bottom sheet) | Tab Spent / Income / Transfer → RPC `post_transaction` |
| History | `/h/[hid]/history` | Filter periode/rekening/kategori/jenis, pagination, **void** dengan alasan |
| Accounts | `/h/[hid]/accounts`, `/accounts/[id]` | Tambah rekening + saldo awal, mutasi, rekonsiliasi (`post_balance_adjustment`), nonaktifkan/hapus |
| Budgets | `/h/[hid]/budgets` | Ringkasan periode, realisasi per kategori, donut alokasi, aturan alokasi (persentase / nominal tetap / sisa dana), hitung alokasi, tutup periode |
| Kategori | `/h/[hid]/categories` | Induk + subkategori, kebutuhan wajib, arsip, hapus |
| Settings | `/h/[hid]/settings` | Nama household, tanggal mulai periode, zona waktu, profil, keluar |
| PWA | `manifest.webmanifest` | Bisa dipasang di layar utama (data keuangan tidak di-cache offline) |

Modul fase berikutnya (Goals, Loans, Import, Vault, Net Worth, Emergency Fund, Health Score, Bills, Forecast,
Assets, Subscriptions, Reports) sudah tampil di navigasi dengan label **Segera**. Tabel dan RPC-nya sudah ada di database.

## Struktur

```text
homebudget/
├── apps/web/                 # Next.js 16 (App Router, proxy.ts, Server Actions) → Vercel
│   ├── app/                  # PAGES: satu-satunya tempat fetch data
│   ├── components/
│   │   ├── atoms/            # Button, Input, Select, Money, Badge, ProgressBar, …
│   │   ├── molecules/        # Field, AmountField, TransactionRow, BudgetProgressRow, Sheet, …
│   │   ├── organisms/        # navigation/, transactions/, accounts/, budgets/, categories/, …
│   │   └── templates/        # AppShell, AuthLayout
│   ├── lib/actions/          # Server Actions: Zod → supabase.rpc(...) → revalidatePath
│   ├── lib/supabase/         # klien server + helper proxy (@supabase/ssr)
│   └── proxy.ts              # refresh sesi + CSP nonce
├── packages/
│   ├── design-tokens/        # tokens.json → dist/tokens.css (:root + @theme Tailwind v4)
│   └── shared/               # skema Zod, format Rupiah/tanggal, tipe, label (+ tes Vitest)
├── supabase/
│   ├── migrations/           # 000000_init.sql (skema lengkap) + 000100_mvp_support.sql
│   └── tests/                # uji asap PGlite + skenario psql asli
└── docs/                     # isi arsip: spesifikasi, skema, design system, video promo
```

## Menjalankan secara lokal

Prasyarat: Node.js ≥ 20.9 dan pnpm 10 (`npm i -g pnpm`).

### 1. Buat project Supabase

1. Buat project di [supabase.com](https://supabase.com), region **Southeast Asia (Singapore)**.
2. Jalankan kedua migrasi **berurutan**. Pilih salah satu cara:
   - **SQL Editor**: buka *SQL Editor*, tempel isi `supabase/migrations/20261217000000_init.sql`, Run;
     lalu lakukan hal yang sama untuk `20261217000100_mvp_support.sql`.
   - **Supabase CLI** (sudah terpasang sebagai dev dependency): `pnpm exec supabase login`,
     `pnpm exec supabase link --project-ref <ref>`, lalu `pnpm exec supabase db push --remote`.
     Tanpa `--remote`, CLI v3 mencoba database lokal (Docker) dan gagal dengan `ECONNREFUSED 127.0.0.1:54322`.
3. *Authentication → URL Configuration*: set **Site URL** ke `http://localhost:3000`
   dan tambahkan `http://localhost:3000/auth/confirm` ke **Redirect URLs** (nanti tambahkan juga domain produksi).
4. Opsional: *Database → Extensions* aktifkan `pg_cron` agar periode anggaran dibuat terjadwal.
   Tanpa `pg_cron` pun aplikasi tetap jalan: periode berjalan dibuat saat dibutuhkan lewat `ensure_current_period`.

### 2. Isi environment

```powershell
Copy-Item apps/web/.env.example apps/web/.env.local
```

Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dari *Project Settings → API Keys*
(anon key lama `eyJ…` juga bisa, lewat `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
Selama variabel ini kosong, aplikasi menampilkan halaman `/setup` berisi petunjuk.

### 3. Install dan jalankan

```powershell
pnpm install
```

```powershell
pnpm dev
```

Buka http://localhost:3000, daftar akun, konfirmasi email, buat household, tambah rekening, lalu catat transaksi.

## Perintah

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | Bangun token desain lalu jalankan Next.js dev server |
| `pnpm build` | Build produksi |
| `pnpm typecheck` | TypeScript di semua paket |
| `pnpm test` | Tes unit `packages/shared` + uji asap database |
| `pnpm db:test` | Terapkan semua migrasi ke Postgres WASM (PGlite) lalu uji alur inti: saldo, transfer, alokasi, void, RLS |
| `pnpm tokens` | Bangun ulang `tokens.css` setelah mengubah `packages/design-tokens/tokens.json` |
| `pnpm db:types` | Buat `database.types.ts` dari project Supabase yang sudah di-link |

Skenario uji lengkap dari arsip (78 pemeriksaan, `supabase/tests/test_scenario.sql`) butuh `psql`;
lihat `docs/tests/run_tests.sh`.

## Akun demo (admin)

`supabase/seed/demo-admin.sql` membuat akun login **admin** (`admin@homebudget.local`) beserta data contoh:
1 household, 9 rekening, kategori kustom (satu diarsipkan), 4 periode anggaran (2 ditutup), aturan alokasi,
±166 transaksi (pemasukan, pengeluaran, transfer, refund, penyesuaian saldo, dan 2 transaksi dibatalkan).
Semua transaksi dibuat lewat RPC asli, jadi ledger, audit log, dan health score terisi seperti pemakaian nyata.
Form login menerima username: `admin` otomatis dibaca sebagai `admin@homebudget.local`.

Password tidak disimpan di repo; berikan lewat variabel lingkungan:

```powershell
$env:HB_ADMIN_PASSWORD = '<password>'; node supabase/seed/run-demo-admin.mjs --test     # uji di PGlite
$env:HB_ADMIN_PASSWORD = '<password>'; node supabase/seed/run-demo-admin.mjs --remote   # ke project yang di-link
```

Menjalankan ulang aman: data household admin dihapus lalu dibuat ulang, akun lain tidak tersentuh.

## Deploy ke Vercel

1. Import repository di Vercel, set **Root Directory** = `apps/web` (Vercel mengenali pnpm workspace).
2. Build command: `cd ../.. && pnpm build`. Function region: `sin1`.
3. Isi environment variables yang sama seperti `.env.local`, dengan `NEXT_PUBLIC_SITE_URL` = domain produksi.
4. Tambahkan `https://<domain>/auth/confirm` ke Redirect URLs Supabase.

## Prinsip yang dijaga (spesifikasi B7)

- Uang `numeric(18,2)`, ditampilkan sebagai Rupiah tanpa desimal; **penjumlahan uang dilakukan di Postgres** (view & RPC).
  Total saldo memakai view `v_household_totals`.
- Mutasi uang **hanya lewat RPC** (`post_transaction`, `void_transaction`, `post_balance_adjustment`,
  `allocate_budget_period`, `close_budget_period`). Tabel transaksi dan ledger hanya bisa dibaca oleh klien.
- Transaksi tidak pernah dihapus: dibatalkan (void) dengan alasan. Periode yang ditutup tidak bisa diubah.
- Arah uang tidak pernah hanya warna: pemasukan selalu `+`, pengeluaran selalu `−`, dengan ikon arah.
- Semua warna, radius, ukuran, dan tipografi berasal dari `tokens.json`; komponen tidak memakai nilai hex.
- Palet **Sage spectrum** (tokens v2): sage tetap warna aksi utama dan pemasukan, coral untuk pengeluaran,
  ditambah 8 warna kategori `cat-*` (lavender, sky, amber, teal, rose, peach, lime, periwinkle) untuk ikon kategori,
  monogram rekening, dan grafik. Warna kategori disimpan di `categories.color`; subkategori mewarisi induknya.
  Spektrum ini juga dipakai di seluruh aplikasi: setiap menu punya warna sendiri, kartu ringkasan, judul bagian,
  progress bar anggaran (warna kategori; amber/merah saat hampir/lewat batas), batang alokasi di Home, dan halaman login.
- **Mode gelap dan terang** (tokens v3): gelap tetap default. Mode terang memakai latar `#F4F7F3` (putih gading bernuansa sage),
  kartu `#FFFFFF`, input `#EEF3EC`, teks `#15201A`, tombol utama sage gelap `#3A7752`, dan versi gelap dari warna spektrum
  (semua teks ≥ 4,5:1). Nilai terang ada di field `light` pada `tokens.json` → blok `[data-theme='light']` di `tokens.css`.
  Tombol ganti tema ada di sidebar, TopBar mobile, halaman login, dan Settings; pilihan disimpan di cookie `hb-theme`
  sehingga halaman langsung tampil dengan tema yang benar.
- **Glass container** (tokens v4): kartu memakai utility `surface`, navigasi `surface-nav`, sheet/menu `surface-sheet`.
  Di mode terang permukaannya kaca semi-transparan (blur, kilau tepi atas, bayangan lembut) di atas latar bergradasi
  spektrum yang samar, sehingga batas kartu terlihat jelas. Di mode gelap nilainya padat, sama seperti sebelumnya.
- **Kartu rekening** (`AccountCard`): rekening tampil sebagai kartu ATM (rasio 1,586:1) dengan warna khas institusi
  (BCA, Mandiri, BRI, BNI, BSI, Jago, GoPay, OVO, DANA, ShopeePay, dll. di `lib/institution-brands.ts`). Tidak memakai
  logo atau desain kartu asli (merek dagang bank); identitas lewat warna + monogram, teks ≥ 4,5:1. Institusi yang tidak
  dikenali memakai warna rekening dari palet Sage spectrum.

## Penyesuaian terhadap spesifikasi

- **Migrasi**: skema arsip dipakai utuh sebagai satu migrasi (berisi tabel semua fase), tidak dipecah per fase.
  Migrasi kedua menambahkan `ensure_current_period`, view `v_household_totals`, dan grant eksplisit untuk Data API.
- **Nama tampilan** disimpan di `profiles.full_name`, karena `household_members` tidak punya policy update.
- **Form**: memakai `useActionState` + skema Zod bersama (validasi di server) dan `<select>` native bergaya design system,
  belum React Hook Form + shadcn/ui. Bottom sheet memakai Vaul sesuai spesifikasi.
- **Belum ada**: Storybook, `eslint-plugin-boundaries`, Playwright E2E, login Google, Worker `vault-api`, dan Edge Function email.
  Semuanya termasuk fase berikutnya.
