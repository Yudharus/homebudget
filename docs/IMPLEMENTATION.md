# Kas Serumah: status implementasi

Dokumen ini mencatat apa yang sudah dibangun dari spesifikasi (`homebudget-chat-summary.md`), apa yang berubah
dari spesifikasi, dan perubahan skema database. Diperbarui: 18 Desember 2026.

Keterangan status: **Selesai**: bisa dipakai lewat UI. **Database saja**: tabel, RPC, dan view sudah ada di
Supabase tetapi belum ada halaman. **Belum**: belum dikerjakan.

## 1. Ringkasan per tahap roadmap (spesifikasi bagian E)

| Tahap | Status | Catatan |
|---|---|---|
| **MVP**: income, expense, accounts, categories, budget | **Selesai** | Semua halaman MVP, auth, onboarding, PWA manifest |
| **V2**: loans, bank import, savings goals | Database saja | RPC `contribute_to_goal`, `record_loan_*`, `prepare/commit_statement_import` siap |
| **V3**: Document Vault, Net Worth, Emergency Fund | Database saja | Worker `vault-api` + R2 belum dibuat |
| **V4**: Health Score, Bill Reminder, Cash Flow Forecast | Database saja | Snapshot health score sudah terisi saat periode ditutup; pg_cron belum aktif |
| **V5**: Assets lengkap, Subscription Tracker, analitik | Database saja | |
| **Phase 2**: aplikasi mobile | Belum | Token desain (`packages/design-tokens`) dan skema Zod (`packages/shared`) sudah siap dipakai ulang |

## 2. Status per fitur (spesifikasi bagian C)

| # | Fitur | Status | Yang tersedia |
|---|---|---|---|
| C1 | Household dan akun | **Selesai** | Daftar, login (email **atau username**), reset password, konfirmasi email, buat household + kategori bawaan, pengaturan household (nama, tanggal mulai periode, zona waktu), profil, keluar |
| C2 | Rekening & dompet (ledger) | **Selesai** | Tambah rekening + saldo awal per tanggal, **kartu rekening** berwarna khas institusi, **pemilih institusi** (37 bank/e-wallet/investasi) + **tambah institusi sendiri** dengan warna kartu, detail mutasi, rekonsiliasi (`post_balance_adjustment`), nonaktifkan, hapus (bila belum ada mutasi) |
| C3 | Kategori & subkategori | **Selesai** | Induk + sub, kebutuhan wajib, **ikon (57) dan warna (8) per kategori**, arsip, hapus, total sub masuk ke induk |
| C4 | Transaksi | **Selesai**: pemasukan, pengeluaran, transfer, void, penyesuaian. Refund: database saja | Form Spent/Income/Transfer (halaman + bottom sheet), riwayat dengan filter & pagination, void dengan alasan |
| C5 | Periode anggaran & alokasi | **Selesai** | Periode otomatis (`ensure_current_period`), aturan persentase/nominal tetap/sisa dana dengan prioritas, hitung ulang / alokasikan pemasukan baru, tutup periode, realisasi per kategori + subkategori, pengeluaran di luar anggaran |
| C6 | Financial Goals | Database saja | |
| C7 | Loans | Database saja | Kategori "Cicilan" dipakai sebagai pengeluaran biasa |
| C8 | Bank Statement Import | Database saja | |
| C9 | Secure Document Vault | Database saja | Butuh Worker `vault-api`, R2, KEK |
| C10 | Asset Management | Database saja | |
| C11 | Net Worth Tracker | Database saja | `include_in_net_worth` sudah diatur per rekening |
| C12 | Emergency Fund Planner | Database saja | `is_essential` sudah diatur per kategori |
| C13 | Financial Health Score | Database saja | Snapshot dibuat oleh `close_budget_period` |
| C14 | Bill Reminder & Subscription | Database saja | |
| C15 | Cash Flow Forecast | Database saja | |
| C16 | Dashboard & laporan | **Sebagian** | Dashboard Home lengkap + grafik; halaman Reports (ekspor) belum |
| C17 | Audit log | **Database saja** | Trigger mengisi `audit_logs` untuk semua tabel penting; belum ada halaman |

Modul yang belum punya halaman tampil di navigasi dengan label **Segera**.

## 3. Halaman dan isinya

| Rute | Isi |
|---|---|
| `/login`, `/register`, `/reset`, `/reset/update` | Form auth dengan Turnstile opsional; login menerima username (`admin` → `admin@homebudget.local`) |
| `/onboarding` | Buat household |
| `/h/[hid]` (Home) | Total saldo, ringkasan periode, **batang alokasi berwarna**, **grafik arus kas 6 periode**, kartu rekening, anggaran teratas, transaksi terbaru |
| `/h/[hid]/add` + sheet | Tambah transaksi (Spent / Income / Transfer) |
| `/h/[hid]/history` | Riwayat + filter periode/rekening/kategori/jenis + tampilkan yang dibatalkan |
| `/h/[hid]/accounts`, `/accounts/[id]` | Kartu rekening, tambah rekening, detail mutasi, rekonsiliasi, pengaturan rekening |
| `/h/[hid]/budgets` | Ringkasan periode, **grafik anggaran vs realisasi**, realisasi per kategori, **donut alokasi**, aturan alokasi, aksi periode |
| `/h/[hid]/categories` | Kelola kategori, ikon, warna |
| `/h/[hid]/settings` | Household, **tema tampilan (gelap/terang)**, profil, sesi |
| `/h/[hid]/more` | Menu semua modul (mobile) |
| `/setup` | Petunjuk bila variabel Supabase belum diisi |

## 4. Tampilan (design system)

Detail lengkap ada di [`design-system/README.md`](design-system/README.md). Ringkasnya:

- **Palet Sage spectrum**: sage untuk identitas, aksi utama, dan pemasukan; coral untuk pengeluaran; 8 warna kategori
  untuk ikon, menu, grafik, dan kartu.
- **Mode gelap (default) dan terang**, tombol ganti tema, pilihan disimpan di cookie `hb-theme`.
- **Glass container** di mode terang (kaca semi-transparan + blur), padat di mode gelap.
- **Kartu rekening** dengan warna khas institusi, tanpa logo atau desain kartu asli bank.
- **Dropdown kustom**: menu melayang (desktop) / bottom sheet (mobile), pencarian, ikon, tombol tambah.
- **Animasi halus**: transisi halaman, kartu muncul bertahap, progress tumbuh, menu pop-in, grafik; mati otomatis
  saat `prefers-reduced-motion`.
- Scrollbar tipis bertema, ikon lucide di semua menu, kartu, dan form.

## 5. Perubahan terhadap spesifikasi

| Topik | Spesifikasi | Implementasi | Alasan |
|---|---|---|---|
| Migrasi | Pecah per fase | Skema arsip dipakai utuh sebagai satu migrasi + migrasi tambahan | Skema sudah lengkap & teruji; memecah berisiko |
| Periode anggaran | Dibuat `pg_cron` | `ensure_current_period` dipanggil saat halaman dibuka (pg_cron tetap didukung) | pg_cron belum aktif di project |
| Total saldo | View | View baru `v_household_totals` | Agregasi uang tetap di Postgres |
| Nama tampilan | `household_members.display_name` | `profiles.full_name` | Tabel anggota tidak punya policy update |
| Login | Email | Email atau username | Permintaan akun demo "admin" |
| Form | React Hook Form + shadcn/ui | `useActionState` + Zod bersama + komponen sendiri (Radix Popover, Vaul) | Lebih sedikit dependensi; validasi tetap di server |
| Tema | Gelap saja (Phase 1) | Gelap (default) + terang | Permintaan pengguna |
| Warna rekening | Monogram | Kartu berwarna khas institusi + monogram | Permintaan pengguna; tanpa logo karena merek dagang |
| Tooling | Storybook, eslint-boundaries, Playwright | Belum | Fase berikutnya |
| Nama produk | HomeBudget | **Kas Serumah** (tampilan & dokumen); nama paket kode `@homebudget/*`, folder repo, cookie `hb-theme`, dan email demo `admin@homebudget.local` tetap | Permintaan pengguna; identitas teknis tidak diubah agar tidak merusak login & build |

## 6. Perubahan skema database

Sumber kebenaran: `supabase/migrations/`. Ringkasan juga ditambahkan di akhir [`homebudget-schema.sql`](homebudget-schema.sql).

| Migrasi | Isi |
|---|---|
| `20261217000000_init.sql` | Skema lengkap dari arsip (semua fase), tanpa perubahan |
| `20261217000100_mvp_support.sql` | RPC `ensure_current_period(household)`, view `v_household_totals`, grant eksplisit Data API untuk `authenticated`, cabut akses `anon` |
| `20261218000000_security_hardening.sql` | Cabut EXECUTE `ensure_current_period` dari `anon`/`public`; default privileges agar fungsi baru tidak otomatis bisa dipanggil `anon` (temuan Supabase security advisor) |

Kolom yang sudah ada di skema dan kini dipakai UI: `categories.icon`, `categories.color`, `accounts.color`
(warna kartu untuk institusi yang tidak dikenali), `accounts.sort_order`.

Data contoh: `supabase/seed/demo-admin.sql` (akun demo admin, lihat README).

## 7. Pengujian

| Uji | Cakupan | Hasil terakhir |
|---|---|---|
| `pnpm test` (Vitest) | Format Rupiah, tanggal zona household, skema Zod, login username | 10/10 lulus |
| `pnpm db:test` (PGlite) | Semua migrasi + saldo, transfer, alokasi, agregasi subkategori, void, RLS, hak `anon` | 15/15 lulus |
| `run-demo-admin.mjs --test` | Seed admin di PGlite, dapat dijalankan ulang | Lulus (166 transaksi) |
| `pnpm build` / `pnpm typecheck` | Seluruh monorepo | Lulus |
| Skenario arsip (78 pemeriksaan) | Butuh `psql` | Belum dijalankan di mesin ini |

Uji visual dilakukan di browser (desktop & mobile, gelap & terang) dengan halaman pratinjau sementara.
Belum ada uji end-to-end otomatis (Playwright).

## 8. Riwayat perubahan

| Commit | Perubahan |
|---|---|
| `e81bfa7` | MVP: monorepo Next.js 16 + Supabase, semua halaman MVP, design tokens, migrasi, uji PGlite |
| `b1f2fdc` | Dropdown kustom, scrollbar bertema, ikon kategori, setup Supabase CLI |
| `2ae014d` | Palet Sage spectrum: warna per kategori dan rekening |
| `ee609b7` | Sage spectrum di seluruh aplikasi |
| `85db416` | Mode gelap dan terang + tombol ganti tema; perbaikan layout mobile |
| `3713871` | Glass container untuk mode terang |
| `13bfdc3` | Akun demo admin, login dengan username, grafik arus kas & anggaran vs realisasi |
| `7dbc877` | Perbaikan legenda diagram alokasi |
| `32b67a8` | Rekening sebagai kartu dengan warna khas bank |
| `b115be2` | Pemilih institusi + tambah institusi |
| `0dab73b` | Animasi halus, migrasi pengerasan keamanan, dokumentasi status, design system, dan keamanan |
| (commit ini) | Ganti nama produk menjadi **Kas Serumah** |

## 9. Langkah berikutnya yang disarankan

1. Terapkan migrasi `20261218000000_security_hardening.sql` ke Supabase dan ikuti checklist di [`SECURITY.md`](SECURITY.md).
2. V2: halaman Goals, Loans, dan Import CSV (RPC sudah siap).
3. Uji end-to-end Playwright untuk alur login → transaksi → alokasi → tutup periode.
4. Storybook untuk komponen design system.
