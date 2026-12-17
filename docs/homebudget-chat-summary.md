# Kas Serumah: Spesifikasi Produk & Teknis

| | |
|---|---|
| **Versi dokumen** | 2.1 (Atomic Design + design system gelap) |
| **Tanggal** | 15 Desember 2026 |
| **Status** | Draft siap implementasi untuk Phase 1 (Web Application) |
| **Stack** | Next.js di **Vercel**, database, auth, dan job di **Supabase**, file, keamanan edge, dan DNS di **Cloudflare** |
| **Lampiran** | `homebudget-schema.sql`: skema lengkap (tabel, RLS, fungsi RPC, view, job). Sudah diuji di PostgreSQL 16 dengan 78 pemeriksaan skenario. |

> **Tagline:** Manage your money, secure your future, and organize your household.

> **Nama produk:** sejak 17 Des 2026 produk ini bernama **Kas Serumah** (sebelumnya HomeBudget).

> **Status implementasi (18 Des 2026):** tahap MVP sudah selesai dan berjalan. Status per fitur, perubahan dari
> spesifikasi ini, dan perubahan skema ada di [`IMPLEMENTATION.md`](IMPLEMENTATION.md). Keamanan aplikasi:
> [`SECURITY.md`](SECURITY.md). Design system terbaru (token v5): [`design-system/README.md`](design-system/README.md).

---

## Daftar Isi

- **Bagian A: Produk**
  - A1. Ringkasan produk
  - A2. Keputusan platform
  - A3. Modul dan tiga pilar
  - A4. Roadmap
- **Bagian B: Arsitektur & Tech Stack**
  - B1. Tech stack
  - B2. Pembagian peran Vercel, Supabase, Cloudflare
  - B3. Diagram arsitektur
  - B4. Domain, jaringan, dan region
  - B5. Lingkungan (local, preview, production)
  - B6. Struktur repository (Atomic Design)
  - B7. Prinsip data dan konsistensi
  - B8. Autentikasi dan multi-tenancy (RLS)
  - B9. Permukaan API
  - B10. Frontend: halaman, navigasi, dan pola UI
  - B11. Design system: Kas Serumah Dark
- **Bagian C: Spesifikasi Teknis per Fitur**
  - C1. Household dan akun
  - C2. Rekening & dompet (ledger)
  - C3. Kategori & subkategori
  - C4. Transaksi: pemasukan, pengeluaran, transfer, refund, penyesuaian
  - C5. Periode anggaran & alokasi otomatis
  - C6. Financial Goals (tabungan)
  - C7. Loans (utang & piutang)
  - C8. Bank Statement Import
  - C9. Secure Document Vault
  - C10. Household Asset Management
  - C11. Net Worth Tracker
  - C12. Emergency Fund Planner
  - C13. Financial Health Score
  - C14. Bill Reminder, Subscription Tracker, dan notifikasi
  - C15. Cash Flow Forecast
  - C16. Dashboard & laporan
  - C17. Audit log
- **Bagian D: Operasional**
  - D1. Background job
  - D2. Keamanan & privasi
  - D3. Testing & CI/CD
  - D4. Environment variables & secrets
  - D5. Observability & backup
- **Bagian E: Roadmap Teknis per Fase**
- **Bagian F: Keputusan Terbuka & Risiko**
- **Lampiran:** ERD, hasil uji skema, sumber

---

# Bagian A: Produk

## A1. Ringkasan produk

Kas Serumah adalah aplikasi web untuk mengelola seluruh keuangan rumah tangga di satu tempat. Pengguna bisa mencatat pemasukan, membagi anggaran, mencatat pengeluaran, mengelola rekening, memantau utang, menyimpan dokumen penting, dan menilai kesehatan finansial keluarga.

Fokus utamanya adalah **alokasi anggaran**, bukan sekadar pencatat pengeluaran. Saat pemasukan dicatat, sistem membaginya ke pos-pos yang sudah disepakati. Alokasi ini bersifat **virtual**: uang tidak berpindah rekening secara otomatis. Saldo rekening hanya berubah lewat transaksi yang benar-benar dicatat.

## A2. Keputusan platform

| Fase | Platform | Isi |
|---|---|---|
| **Phase 1 (sekarang)** | Web application (Next.js), responsive, mobile-first | Semua fitur berjalan di browser desktop, tablet, dan HP. Tidak ada native app. |
| **Phase 2** | Android & iOS | Memakai backend yang sama (Supabase dan Worker). Menambah push notification, login biometrik, dan upload dokumen langsung dari kamera. |

Implikasi arsitektur: logika bisnis ditempatkan di backend (fungsi Postgres dan Worker), bukan di frontend web, agar Phase 2 bisa langsung memakainya. Phase 1 hanya membangun **satu** frontend.

## A3. Modul dan tiga pilar

| Pilar | Modul | Fase |
|---|---|---|
| **Manage Money** | Financial Planner & Budget Allocation | MVP |
| | Accounts & Wallets | MVP |
| | Categories & Subcategories | MVP |
| | Loans (utang, piutang, cicilan) | V2 |
| | Bank Statement Import (CSV, XLSX) | V2 |
| | Financial Goals (tabungan) | V2 |
| **Protect Your Household** | Secure Document Vault | V3 |
| | Emergency Fund Planner | V3 |
| | Bill Reminder & Recurring Payments | V4 |
| **Grow Your Wealth** | Net Worth Tracker | V3 |
| | Financial Health Score | V4 |
| | Cash Flow Forecast | V4 |
| | Household Asset Management (lengkap) | V5 |
| | Subscription Tracker | V5 |

Tiga fitur pembeda dari pencatat pengeluaran biasa adalah **Net Worth Tracker**, **Financial Health Score**, dan **Emergency Fund Planner**. Ketiganya menjawab pertanyaan apakah keuangan rumah tangga makin kuat dari waktu ke waktu.

## A4. Roadmap

| Tahap | Fokus fitur | Fondasi teknis yang dibangun |
|---|---|---|
| **MVP** | Income, expense, accounts, categories, budget | Auth, household, RLS, ledger, RPC transaksi, alokasi, periode |
| **V2** | Loans, bank import, savings goals | Jadwal cicilan, pipeline import dan deteksi duplikat |
| **V3** | Document Vault, Net Worth, Emergency Fund | Worker + R2 + enkripsi, aset dasar dan valuasi |
| **V4** | Financial Health Score, Bill Reminder, Cash Flow Forecast | pg_cron, notifikasi, Edge Function email |
| **V5** | Assets (lengkap), Subscription Tracker, analisis lanjutan | Log perawatan, garansi, analitik tren |

Urutan ini memastikan perhitungan transaksi dan saldo sudah benar sebelum fitur analisis dibangun di atasnya.

> **Penyesuaian roadmap:** Net Worth (V3) membutuhkan nilai aset seperti rumah dan kendaraan. Karena itu, tabel aset minimal (`assets` dan `asset_valuations`) dibangun di V3. Fitur Asset Management lengkap (garansi, perawatan, tautan dokumen) tetap di V5.

---

# Bagian B: Arsitektur & Tech Stack

## B1. Tech stack

| Layer | Teknologi | Peran | Catatan |
|---|---|---|---|
| **Framework web** | Next.js 16 (App Router) + React 19 + TypeScript | UI, Server Components, Server Actions | Next.js 16 mengganti `middleware.ts` menjadi `proxy.ts` yang berjalan di runtime Node.js. Butuh Node.js ≥ 20.9. |
| **Styling & komponen** | Tailwind CSS v4, shadcn/ui (Radix UI) sebagai *primitives*, Vaul (bottom sheet), lucide-react, Storybook | Atomic Design (atoms → molecules → organisms → templates → pages) | Token dari design system Kas Serumah Dark (B11): sage untuk pemasukan dan aksi utama, coral untuk pengeluaran atau jatuh tempo |
| **Form & validasi** | React Hook Form + Zod | Validasi di client dan server memakai skema yang sama | Skema Zod di `packages/shared` |
| **Data fetching** | Server Components dan Server Actions; TanStack Query untuk daftar interaktif | Membaca data via view, menulis via RPC | Tidak ada agregasi uang di JavaScript |
| **Grafik** | Recharts | Tren pemasukan dan pengeluaran, donut alokasi, net worth bulanan | |
| **Format** | `Intl.NumberFormat('id-ID')`, date-fns (locale `id`) | Rupiah tanpa desimal, tanggal Indonesia | |
| **Parsing import** | Papa Parse (CSV), SheetJS CE (XLSX) | Dijalankan di browser dalam Web Worker | SheetJS dipasang dari `cdn.sheetjs.com`. Versi di npm berhenti di 0.18.5 yang punya celah keamanan. |
| **PWA** | `app/manifest.ts` bawaan Next.js + service worker minimal | Bisa dipasang di layar utama HP | Data keuangan **tidak** di-cache offline |
| **Database** | Supabase Postgres (15+), region Singapore | Sumber data utama, RLS, fungsi RPC (plpgsql), view | Skema lengkap ada di lampiran |
| **Auth** | Supabase Auth: email + password, Google OAuth (opsional), CAPTCHA Cloudflare Turnstile. **Tanpa MFA/OTP dan tanpa peran.** | Sesi lewat cookie (`@supabase/ssr`), verifikasi JWT lokal via JWKS | Gunakan JWT signing keys asimetris |
| **Job terjadwal** | Supabase `pg_cron` + `pg_net` | Periode anggaran, tagihan, pengingat, snapshot net worth | Jadwal ditulis dalam UTC |
| **Fungsi server** | Supabase Edge Functions (Deno) | Kirim email notifikasi | |
| **Penyimpanan file** | Cloudflare R2 (bucket privat) | Dokumen vault dan foto struk, dalam bentuk ciphertext | Tidak ada public bucket atau link permanen |
| **File gateway** | Cloudflare Worker `vault-api` | Verifikasi JWT, enkripsi AES-256-GCM, streaming dari dan ke R2 | Melewati batas body 4,5 MB di Vercel Functions |
| **Edge security** | Vercel Firewall untuk aplikasi; Cloudflare WAF dan rate limiting untuk `files.<domain>`; Turnstile untuk form auth | | |
| **DNS** | Cloudflare DNS | Record aplikasi diset **DNS-only** ke Vercel | Lihat B4 |
| **Hosting web** | Vercel, function region `sin1` | Deploy produksi dan preview per pull request | |
| **Email** | Penyedia transaksional (mis. Resend) dan custom SMTP untuk Supabase Auth | Pengingat tagihan, reset password | **Di luar tiga platform utama** (lihat Bagian F) |
| **Testing** | Vitest, Playwright, pgTAP (`supabase test db`) | Unit, end-to-end, RLS, dan RPC | |
| **CI/CD** | GitHub Actions, Vercel Git integration, Supabase CLI, Wrangler | Migrasi, deploy web, deploy Worker | |
| **Monorepo** | pnpm workspaces (+ Turborepo opsional) | `apps/web`, `workers/vault-api`, `supabase`, `packages/shared` | |

## B2. Pembagian peran Vercel, Supabase, Cloudflare

| Platform | Tanggung jawab | Tidak dipakai untuk |
|---|---|---|
| **Vercel** | Hosting Next.js (SSR, Server Actions, `proxy.ts` untuk refresh sesi dan CSP), preview deployment, Vercel Firewall, log aplikasi | Menyimpan file, menjalankan job terjadwal, menyimpan data |
| **Supabase** | Postgres sebagai sumber kebenaran, Auth, RLS, RPC untuk semua mutasi uang, view laporan, pg_cron, Edge Functions, Vault untuk secret milik pg_net | Menyimpan dokumen sensitif (dokumen ada di R2) |
| **Cloudflare** | DNS, R2 untuk file terenkripsi, Worker `vault-api`, Turnstile, WAF dan rate limit untuk subdomain file, penyimpanan KEK (Worker secret atau Secrets Store) | Proxy di depan aplikasi Vercel |

Pemisahan ini juga berfungsi sebagai kontrol keamanan. **Ciphertext** dokumen ada di Cloudflare R2, **kunci data yang terbungkus** (wrapped DEK) ada di Supabase, dan **kunci pembungkus** (KEK) ada di secret Worker. Membobol satu penyedia saja tidak cukup untuk membaca dokumen.

## B3. Diagram arsitektur

```mermaid
flowchart LR
  U["Browser / PWA<br/>mobile-first"]
  V["Vercel<br/>Next.js 16 App Router<br/>Server Components, Server Actions, proxy.ts"]
  SA["Supabase API<br/>Auth, PostgREST, RPC"]
  DB[("Supabase Postgres<br/>RLS, RPC, views")]
  W["Cloudflare Worker<br/>vault-api"]
  R2[("Cloudflare R2<br/>bucket privat, ciphertext")]
  CRON["pg_cron + pg_net"]
  EF["Supabase Edge Function<br/>send-notifications"]
  MAIL["Penyedia email"]
  TS["Cloudflare Turnstile"]

  U -- "HTTPS (DNS-only)" --> V
  V -- "@supabase/ssr + JWT pengguna" --> SA
  U -- "supabase-js (Client Components)" --> SA
  SA --> DB
  U -- "upload / download dokumen<br/>Bearer JWT" --> W
  W -- "verifikasi JWT (JWKS)<br/>RPC dengan JWT pengguna" --> SA
  W -- "AES-256-GCM" --> R2
  CRON --> DB
  CRON -- "HTTP" --> EF
  EF --> MAIL
  U -. "token CAPTCHA" .-> TS
  TS -. "diverifikasi oleh" .-> SA
```

## B4. Domain, jaringan, dan region

| Host | Mengarah ke | Mode Cloudflare | Catatan |
|---|---|---|---|
| `app.<domain>` | Vercel | **DNS-only (awan abu-abu)** | Vercel tidak menyarankan reverse proxy di depan deployment karena mengurangi visibilitas firewall dan bot protection, menambah latensi, dan menimbulkan masalah cache. |
| `files.<domain>` | Cloudflare Worker `vault-api` (custom domain) | Proxied | WAF, rate limiting, dan CORS hanya untuk origin `app.<domain>` |
| `<ref>.supabase.co` | Supabase | n/a | Custom domain Supabase bersifat opsional (add-on berbayar) |

Region yang dipilih adalah yang terdekat dengan Indonesia: Supabase di `ap-southeast-1` (Singapore), Vercel Functions di `sin1`, dan R2 dengan location hint `apac`. Artinya data disimpan **di luar Indonesia**. Lihat catatan UU PDP di D2.

> `<domain>` sengaja ditulis sebagai placeholder. Di chat muncul teks `devcreations.com` dan `budgetbuddie.com` yang belum dikonfirmasi sebagai domain produk (lihat Bagian F).

## B5. Lingkungan (local, preview, production)

| Lingkungan | Web | Database | Worker | Catatan |
|---|---|---|---|---|
| **Local** | `pnpm dev` | `supabase start` (Docker), migrasi dan seed | `wrangler dev` dengan R2 lokal | CAPTCHA dimatikan |
| **Preview** | Vercel Preview per pull request | Project Supabase **staging** terpisah (atau Supabase Branching) | Worker `vault-api-staging` + bucket staging | CAPTCHA Supabase berlaku untuk semua request. Hostname preview Vercel yang berubah-ubah membuat Turnstile gagal, jadi matikan CAPTCHA di project staging atau pakai test key. |
| **Production** | Vercel Production (`app.<domain>`) | Project Supabase production | Worker `vault-api` + bucket production | Backup aktif |

Data produksi **tidak pernah** disalin ke staging. Staging memakai data seed sintetis.

## B6. Struktur repository (Atomic Design)

Komponen UI disusun dengan **Atomic Design**: *atoms* → *molecules* → *organisms* → *templates* → *pages*. Route App Router di `app/` berperan sebagai **pages**. Nama dan pengelompokan komponen mengikuti design system Kas Serumah Dark (lihat B11).

```text
homebudget/
├── apps/
│   └── web/                              # Next.js 16 → Vercel
│       ├── app/                          # PAGES: route App Router (data fetching di sini)
│       │   ├── (auth)/login|register|reset/page.tsx
│       │   ├── (app)/h/[hid]/
│       │   │   ├── layout.tsx            # memakai templates/AppShell
│       │   │   ├── page.tsx              # Home dashboard
│       │   │   ├── history/ accounts/ budgets/ goals/ loans/ import/
│       │   │   ├── vault/ net-worth/ emergency-fund/ health/ bills/
│       │   │   ├── forecast/ reports/ settings/
│       │   │   └── @modal/(.)add/page.tsx  # sheet "Tambah transaksi"
│       │   ├── globals.css               # @import tokens.css + Tailwind v4 @theme
│       │   └── manifest.ts
│       ├── components/
│       │   ├── primitives/               # hasil generate shadcn/ui (Radix). Tidak dipakai langsung oleh pages.
│       │   ├── atoms/                    # elemen terkecil, tanpa state bisnis
│       │   │   ├── Button/  IconButton/  Link/  Label/  Input/  TextArea/
│       │   │   ├── Checkbox/  Radio/  Switch/  Badge/  Tag/  Avatar/
│       │   │   ├── Icon/  Spinner/  Skeleton/  Keyline/  Logo/
│       │   │   ├── Money/                # format Rupiah + tanda +/− + warna income/expense
│       │   │   └── ProgressBar/  ProgressCircle/  ProgressHalfCircle/
│       │   ├── molecules/                # gabungan beberapa atom dengan satu tujuan
│       │   │   ├── Field/                # Label + Input + hint/error
│       │   │   ├── AmountField/  SearchField/  DateField/  Dropdown/  MultiSelect/
│       │   │   ├── FileDropzone/  ButtonGroup/  SegmentedTabs/
│       │   │   ├── Alert/  Toast/  EmptyState/  SectionHeader/  Breadcrumbs/  Pagination/
│       │   │   ├── AccountChip/  CategoryChip/  AvatarGroup/  AvatarLabel/
│       │   │   ├── StatTile/  TransactionRow/  BudgetProgressRow/  ObligationRow/
│       │   │   └── ListItem/
│       │   ├── organisms/                # blok UI utuh per fitur
│       │   │   ├── navigation/           # BottomNav, SideNav, TopBar, MoreMenu
│       │   │   ├── transactions/         # TransactionForm (Spent/Income/Transfer), TransactionList, FilterSheet
│       │   │   ├── accounts/             # AccountCarousel, AccountPickerSheet, LedgerTable
│       │   │   ├── budgets/              # BudgetSummary, AllocationDonut, AllocationRuleTable
│       │   │   ├── goals/  loans/        # GoalCard, LoanCard, InstallmentSchedule
│       │   │   ├── import/               # ColumnMapper, ImportPreviewTable, ImportResult
│       │   │   ├── vault/                # VaultFileGrid, UploadSheet, DocumentViewer
│       │   │   ├── insights/             # NetWorthChart, HealthScoreCard, EmergencyFundGauge, ForecastCard
│       │   │   └── bills/                # BillList, SubscriptionTable
│       │   └── templates/                # kerangka halaman tanpa data nyata
│       │       ├── AppShell/             # mobile: TopBar + BottomNav; desktop: SideNav
│       │       ├── AuthLayout/  DetailLayout/  WizardLayout/  SettingsLayout/
│       ├── lib/
│       │   ├── supabase/                 # server.ts, client.ts, helper proxy
│       │   ├── actions/                  # Server Actions → supabase.rpc(...)
│       │   ├── import/                   # parser CSV/XLSX + preset bank (Web Worker)
│       │   └── vault/                    # klien upload/download ke files.<domain>
│       └── proxy.ts                      # refresh sesi + CSP nonce
├── workers/
│   └── vault-api/                        # Cloudflare Worker (R2 + enkripsi)
├── supabase/
│   ├── migrations/  functions/send-notifications/  tests/  seed.sql
├── packages/
│   ├── design-tokens/                    # tokens.json (sumber tunggal) → tokens.css + preset Tailwind (+ React Native di Phase 2)
│   └── shared/                           # database.types.ts, skema Zod, util Rupiah
└── .github/workflows/
```

**Isi satu folder komponen.**

```text
components/molecules/TransactionRow/
├── TransactionRow.tsx          # komponen (props saja, tanpa fetch)
├── TransactionRow.stories.tsx  # Storybook: semua varian & state
├── TransactionRow.test.tsx     # Vitest + Testing Library
└── index.ts                    # export publik
```

**Aturan dependensi** (ditegakkan dengan `eslint-plugin-boundaries` di CI):

| Lapisan | Boleh mengimpor | Data & efek samping |
|---|---|---|
| `primitives` | library pihak ketiga (Radix) | Tidak ada |
| `atoms` | `primitives`, `design-tokens` | Hanya props. Tidak boleh mengimpor atom lain kecuali `Icon`. |
| `molecules` | `atoms` | Hanya props dan state UI lokal (mis. buka/tutup) |
| `organisms` | `molecules`, `atoms` | Boleh memanggil Server Action yang **diterima lewat props** dan memakai hook UI (TanStack Query untuk daftar). Tidak boleh mengimpor organism lain dari folder fitur berbeda. |
| `templates` | `organisms`, `molecules`, `atoms` | Tata letak dan slot saja. Tidak ada data nyata. |
| `app/` (pages) | semua lapisan, `lib/` | **Satu-satunya** tempat fetch data (Server Components) dan penyambung Server Action |

Prinsip tambahan:
- Atom dan molekul **tidak tahu domain database**. `TransactionRow` menerima `{ title, category, amount, direction, date }`, bukan baris tabel `transactions`. Pemetaan dari tipe database dilakukan di page atau organism.
- `'use client'` hanya dipasang di komponen yang butuh interaksi. Atom statis tetap Server Component.
- Setiap komponen memiliki story Storybook yang dikelompokkan dengan judul `Atoms/…`, `Molecules/…`, `Organisms/…`, sehingga katalognya sama dengan design system.
- Phase 2 (mobile) **tidak** memakai ulang komponen React DOM. Yang dipakai bersama adalah `packages/design-tokens` dan `packages/shared`, sementara susunan atom, molekul, dan organisme diulang di React Native dengan nama yang sama.

## B7. Prinsip data dan konsistensi

1. **Uang** disimpan sebagai `numeric(18,2)`, tidak pernah `float`. UI menampilkan Rupiah tanpa desimal. Penjumlahan dan agregasi uang dilakukan di Postgres (view dan RPC), bukan di JavaScript.
2. **Tanggal transaksi** bertipe `date` mengikuti zona waktu household (default `Asia/Jakarta`). Gunakan `household_today()`, bukan `current_date` server yang berjalan dalam UTC.
3. **Ledger.** Setiap transaksi memiliki satu atau lebih `ledger_entries` bertanda (+ uang masuk, − uang keluar). Saldo rekening tidak disimpan, tetapi dihitung dari `opening_balance + SUM(ledger)`. Transfer internal menghasilkan dua leg yang totalnya nol.
4. **Mutasi uang hanya lewat RPC.** Tabel `transactions`, `ledger_entries`, `loan_payments`, dan `goal_contributions` hanya bisa dibaca oleh klien (RLS select-only). Semua penulisan lewat fungsi `SECURITY DEFINER` dengan `search_path = ''` dan pemeriksaan keanggotaan eksplisit.
5. **Tidak ada hapus.** Transaksi dibatalkan dengan `void_transaction` (wajib menyertakan alasan). "Edit" di UI berarti void lalu membuat transaksi baru, sehingga jejak audit tetap utuh.
6. **Periode yang sudah ditutup bersifat immutable.** Trigger menolak insert, update, atau void di tanggal periode tertutup. Koreksi dicatat sebagai `adjustment` di periode berjalan.
7. **State turunan dihitung di view**, bukan disimpan: sisa pokok pinjaman, status cicilan, progres tujuan, dan realisasi anggaran. Akibatnya void selalu aman tanpa perlu sinkronisasi.
8. **Multi-tenancy berlapis.** Setiap tabel memiliki `household_id`. Ada RLS di semua tabel, dan **composite foreign key** `(household_id, x_id)` mencegah referensi lintas household di level database.
9. **Snapshot aturan.** Setiap alokasi menyimpan `rule_snapshot` (aturan dan basis pemasukan saat dihitung), sehingga mengubah aturan tidak mengubah laporan periode lama.
10. **Transparansi.** Kekurangan dana ditampilkan sebagai `unallocated` negatif dan `is_funded = false`. Kategori tidak pernah dikurangi diam-diam.

## B8. Autentikasi dan multi-tenancy (RLS)

**Alur sesi (web).** `@supabase/ssr` menyimpan sesi di cookie. `proxy.ts` (Next.js 16) me-refresh sesi di setiap request. Di server, gunakan `supabase.auth.getClaims()` yang memverifikasi JWT secara lokal dengan JWKS Supabase (JWT signing keys asimetris). Klien tidak pernah memegang secret key.

**Tanpa MFA/OTP.** Login cukup dengan email + password (atau Google). Tidak ada verifikasi kode OTP, termasuk untuk Document Vault. Perlindungan vault bertumpu pada sesi login, enkripsi per dokumen, audit log, dan RLS (lihat risiko di Bagian F).

**CAPTCHA.** Turnstile pada sign-up, sign-in, dan reset password memakai integrasi CAPTCHA bawaan Supabase Auth.

**Tanpa peran (role) dan tanpa undangan.** Tidak ada `owner`, `admin`, atau `member`, dan tidak ada fitur mengundang anggota. **Satu household = satu akun login.** Jika dipakai berdua (suami dan istri), keduanya masuk dengan akun yang sama. Pemilik akun punya hak penuh atas seluruh data household-nya. Tabel `household_members` tetap ada sebagai penghubung user → household dan menjadi dasar semua RLS, sehingga fitur multi-akun bisa ditambahkan kembali nanti tanpa mengubah skema data lain.

Fungsi pembantu yang dipakai semua policy:

```sql
-- Dipakai di semua RLS policy. SECURITY DEFINER agar tidak rekursif terhadap RLS household_members.
-- Tidak ada peran dan tidak ada undangan: satu household = satu akun login (pembuatnya).
-- household_members tetap dipakai sebagai penghubung user → household (dasar semua RLS).
create or replace function public.is_household_member(p_household_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = p_household_id
      and m.user_id = (select auth.uid())
  );
$$;

-- "Hari ini" menurut zona waktu household, bukan UTC server.
create or replace function public.household_today(p_household_id uuid)
returns date language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce(h.timezone, 'Asia/Jakarta'))::date
  from public.households h where h.id = p_household_id;
$$;
```

Pola RLS yang dipakai:

| Pola | Tabel | Aturan |
|---|---|---|
| Baca & tulis anggota | accounts, categories, allocation_rules, budget_periods, budget_allocations, savings_goals, loans, loan_installments, recurring_bills, recurring_incomes, statement_imports, statement_import_rows, categorization_rules, assets, asset_valuations, asset_maintenance_logs, document_folders, transaction_attachments | `is_household_member(household_id)` |
| Hanya baca (tulis via RPC) | transactions, ledger_entries, goal_contributions, loan_payments, bill_occurrences, net_worth_snapshots, financial_health_snapshots, audit_logs | select bila anggota |
| Anggota (vault) | documents (baca/tulis), document_versions (baca; ditulis lewat RPC vault) | `is_household_member(household_id)` |
| Khusus | households (update dan hapus oleh pemilik akun), household_members (hanya baca; baris dibuat oleh `create_household`), notifications (hanya milik sendiri, hanya kolom `read_at` yang bisa diubah) | |

```sql
-- Pola 1: anggota household boleh membaca & menulis langsung (data perencanaan, bukan mutasi uang).
do $$
declare
  t text;
begin
  foreach t in array array['accounts', 'categories', 'allocation_rules', 'budget_periods', 'budget_allocations',
      'savings_goals', 'loans', 'loan_installments', 'recurring_bills', 'recurring_incomes',
      'statement_imports', 'statement_import_rows', 'categorization_rules', 'assets', 'asset_valuations',
      'asset_maintenance_logs', 'document_folders', 'transaction_attachments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for all to authenticated
                      using (public.is_household_member(household_id))
                      with check (public.is_household_member(household_id))', t || '_member_rw', t);
  end loop;

  -- Pola 2: hanya baca; penulisan wajib lewat fungsi RPC agar ledger konsisten.
  foreach t in array array['transactions', 'ledger_entries', 'goal_contributions', 'loan_payments',
      'bill_occurrences', 'net_worth_snapshots', 'financial_health_snapshots', 'audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated
                      using (public.is_household_member(household_id))', t || '_member_read', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or exists (
    select 1 from public.household_members a
    join public.household_members b on b.household_id = a.household_id
    where a.user_id = (select auth.uid()) and b.user_id = profiles.id));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter table public.households enable row level security;
create policy households_read on public.households for select to authenticated
  using (public.is_household_member(id));
create policy households_update_member on public.households for update to authenticated
  using (public.is_household_member(id)) with check (public.is_household_member(id));
create policy households_delete_member on public.households for delete to authenticated
  using (public.is_household_member(id));

alter table public.household_members enable row level security;
create policy members_read on public.household_members for select to authenticated
  using (public.is_household_member(household_id));


-- Document Vault: cukup anggota household. Tidak ada MFA dan tidak ada hak akses per dokumen.
alter table public.documents enable row level security;
create policy documents_member_rw on public.documents for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

alter table public.document_versions enable row level security;
create policy document_versions_member_read on public.document_versions for select to authenticated
  using (public.is_household_member(household_id));

alter table public.notifications enable row level security;
create policy notifications_own_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_own_mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
```

## B9. Permukaan API

Tidak ada server API terpisah. Ada tiga pintu masuk yang semuanya memakai **JWT pengguna**, sehingga RLS selalu berlaku:

| Pintu | Dipakai untuk | Konsumen |
|---|---|---|
| **Supabase PostgREST** (tabel dan view) | Membaca data, CRUD data perencanaan (kategori, aturan, rekening, tagihan) | Server Components, Client Components, aplikasi mobile Phase 2 |
| **Supabase RPC** (`supabase.rpc(...)`) | Semua mutasi uang dan perhitungan (alokasi, net worth, health score, forecast) | Server Actions, aplikasi mobile Phase 2, Worker |
| **Worker `files.<domain>`** | Upload dan download dokumen terenkripsi | Web, aplikasi mobile Phase 2 |

Server Actions di Next.js hanya membungkus RPC: validasi Zod, panggil RPC, terjemahkan error, lalu `revalidatePath`. Logika bisnis tidak ditulis ulang di TypeScript.

```ts
// apps/web/lib/actions/transactions.ts
'use server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { expenseInput } from '@homebudget/shared/schemas'

export async function addExpense(raw: unknown) {
  const input = expenseInput.parse(raw)                 // Zod: nominal > 0, tanggal valid, uuid
  const supabase = await createClient()                 // sesi dari cookie, JWT pengguna
  const { data: id, error } = await supabase.rpc('post_transaction', {
    p_household_id: input.householdId,
    p_type: 'expense',
    p_amount: input.amount,
    p_transaction_date: input.date,                     // 'YYYY-MM-DD' zona household
    p_account_id: input.accountId,
    p_category_id: input.categoryId,
    p_description: input.description ?? null,
  })
  if (error) return { ok: false as const, message: error.message }  // pesan RPC sudah berbahasa Indonesia
  revalidatePath(`/h/${input.householdId}`)
  return { ok: true as const, id }
}
```

Tipe TypeScript dibuat otomatis dengan `supabase gen types typescript` dan disimpan di `packages/shared/database.types.ts`, lalu diperbarui setiap kali ada migrasi.

## B10. Frontend: halaman, navigasi, dan pola UI

**Rute (App Router).** Semua halaman aplikasi berada di bawah `/h/[hid]` (household aktif), sehingga satu pengguna bisa menjadi anggota lebih dari satu household.

| Rute | Halaman | Sumber data utama |
|---|---|---|
| `/h/[hid]` | Home dashboard | `v_account_balances`, `v_period_summary`, `v_budget_vs_actual`, transaksi terbaru |
| `/h/[hid]/history` | Riwayat transaksi (filter periode, kategori, rekening, anggota) | `transactions` + `ledger_entries` |
| `@modal/add` (intercepting route) | Tambah transaksi: tab **Spent / Income / Transfer** | RPC `post_transaction` |
| `/h/[hid]/accounts`, `/accounts/[id]` | Daftar rekening, detail mutasi | `v_account_balances`, `ledger_entries` |
| `/h/[hid]/budgets` | Periode, alokasi, aturan, realisasi | `v_budget_vs_actual`, `allocation_rules` |
| `/h/[hid]/categories` | Kategori dan subkategori | `categories` |
| `/h/[hid]/goals` | Financial Goals | `v_goal_progress` |
| `/h/[hid]/loans`, `/loans/[id]` | Pinjaman, jadwal, pembayaran | `v_loan_summary`, `v_loan_installment_status` |
| `/h/[hid]/import`, `/import/[id]` | Upload, mapping, preview, konfirmasi | `statement_imports`, `statement_import_rows` |
| `/h/[hid]/vault`, `/vault/[docId]` | Document Vault | `documents`, Worker |
| `/h/[hid]/net-worth`, `/assets` | Net Worth dan aset | RPC `net_worth`, `net_worth_snapshots`, `assets` |
| `/h/[hid]/emergency-fund` | Emergency Fund Planner | RPC `emergency_fund_status` |
| `/h/[hid]/health` | Financial Health Score | RPC `financial_health`, `financial_health_snapshots` |
| `/h/[hid]/bills`, `/subscriptions` | Tagihan dan langganan | `v_upcoming_obligations`, `v_subscription_costs` |
| `/h/[hid]/forecast` | Cash Flow Forecast | RPC `forecast_cash_flow` |
| `/h/[hid]/reports` | Laporan bulanan | `v_period_summary`, `v_budget_vs_actual` |
| `/h/[hid]/settings` | Household, profil, preferensi | `households`, `household_members` |

**Navigasi.**

| Perangkat | Tampilan |
|---|---|
| Mobile browser | Bottom navigation: **Home, History, (+) Add, Accounts, More**. Menu More berisi Loans, Budgets, Financial Goals, Document Vault, Import Statement, Financial Health, Net Worth, Emergency Fund, Bill Reminder, Cash Flow Forecast, Assets, Subscriptions, Reports, Settings. |
| Tablet | Sidebar yang bisa diciutkan |
| Desktop | Sidebar dengan kelompok **Manage Money / Protect / Grow** dan dashboard lebar (bukan tampilan mobile yang diperbesar) |

**Pola UI.** Bottom sheet (Vaul) dipakai untuk memilih rekening, kategori, dan filter di mobile. Rekening ditampilkan sebagai chip atau kartu. Tombol tambah transaksi mudah dijangkau satu tangan. Setiap angka ringkasan diberi label yang jelas: **Total saldo rekening** tidak sama dengan **Sisa anggaran**.

## B11. Design system: Kas Serumah Dark

Design system disimpan sebagai artifact terpisah, **Kas Serumah Dark**, yang berisi token, tipografi, komponen dengan preview, dan panduan penggunaan. Strukturnya mengacu pada kategori dokumentasi CollectiveKit (Navigation, Wayfinding, Data Display, Functional Components) yang dipetakan ke lapisan Atomic Design.

| Keputusan | Nilai |
|---|---|
| Tema | Gelap saja di Phase 1. Latar nyaris hitam `#070908` dengan sedikit rona hijau (bukan `#000`), permukaan `#0D110F` → `#1B211D`. |
| Warna utama | Hijau sage `#8DBF9E` (bukan hijau murni). Tombol utama memakai teks gelap di atas sage. |
| Income / expense | Sage terang `#A6D9B5` dengan tanda **+**, coral `#F0937F` dengan tanda **−**. Tanda dan ikon arah selalu menyertai warna. |
| Font | Plus Jakarta Sans (angka tabular untuk nominal) |
| Grid & radius | Kelipatan 4 px. Radius 8/12/16/24 px dan pill. |
| Sumber token di kode | `packages/design-tokens/tokens.json` → `tokens.css` (CSS custom properties) → `@theme` Tailwind v4 |

Komponen di B6 memakai nama yang sama dengan komponen di design system. Setiap perubahan token dilakukan di `tokens.json`, lalu dibangun ulang. Nilai warna tidak boleh ditulis langsung di komponen.

---

# Bagian C: Spesifikasi Teknis per Fitur

Setiap fitur memakai format yang sama: ringkasan fungsional, tabel, logika, RPC dan API, halaman, job, dan kriteria penerimaan. Tanda ✅ berarti perilaku tersebut sudah diverifikasi oleh uji skema (lihat Lampiran).

## C1. Household dan akun

**Fungsional.** Setelah registrasi, pengguna membuat household. Tidak ada fitur mengundang anggota: satu household dipakai oleh satu akun login (bisa dipakai bersama pasangan dengan akun yang sama). Kategori bawaan dibuat otomatis dan bisa diubah.

**Tabel.**

```sql
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  locale      text not null default 'id',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.households (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null check (char_length(name) between 1 and 80),
  base_currency           char(3) not null default 'IDR',
  timezone                text not null default 'Asia/Jakarta',
  period_start_day        smallint not null default 1 check (period_start_day between 1 and 28),
  emergency_target_months smallint not null default 6 check (emergency_target_months in (6, 9, 12)),
  created_by              uuid not null references auth.users (id),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  display_name text,
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index household_members_user_idx on public.household_members (user_id);
```

**Logika.**
- `create_household` membuat household, menjadikan pembuatnya anggota pertama (tanpa peran khusus), dan mengisi kategori bawaan (struktur dari chat: Kebutuhan WC → Sabun mandi/Sampo/Pasta gigi/Tisu, Kebutuhan Rumah → Wi-Fi/Listrik/Air/Gas, dan seterusnya).
- Pengguna lain tidak bisa melihat atau bergabung ke household ini. Tidak ada token, link undangan, maupun email undangan.
- `period_start_day` (1–28) mengatur periode anggaran, misalnya mulai tanggal 25 jika mengikuti tanggal gajian.

**RPC.** `create_household(name, display_name)`

**Kriteria penerimaan.** ✅ Profil otomatis dibuat saat registrasi. ✅ Kategori bawaan terbentuk. ✅ Pembuat household adalah satu-satunya anggota. ✅ Akun lain tidak bisa melihat household. ✅ Fungsi undangan tidak ada.

## C2. Rekening & dompet (ledger)

**Fungsional.** Household bisa memiliki banyak rekening (BCA, Mandiri, BRI, Jago, Wise, GoPay, tunai, kartu kredit). Saldo diperbarui otomatis dari mutasi.

**Tabel dan view.**

```sql
create type public.account_type      as enum ('bank', 'e_wallet', 'cash', 'credit_card', 'investment', 'other');

create table public.accounts (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id) on delete cascade,
  owner_user_id        uuid references auth.users (id) on delete set null,
  name                 text not null check (char_length(name) between 1 and 60),
  account_type         public.account_type not null,
  institution          text,                         -- BCA, Mandiri, BRI, Jago, Wise, GoPay, ...
  currency             char(3) not null default 'IDR',
  opening_balance      numeric(18,2) not null default 0,
  opening_balance_date date not null default current_date,
  include_in_net_worth boolean not null default true,
  color                text,
  icon                 text,
  sort_order           integer not null default 0,
  is_active            boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (household_id, id),
  unique (household_id, name)
);

create table public.ledger_entries (
  id             bigint generated always as identity primary key,
  household_id   uuid not null references public.households (id) on delete cascade,
  transaction_id uuid not null,
  account_id     uuid not null,
  amount         numeric(18,2) not null check (amount <> 0),  -- + uang masuk rekening, − uang keluar
  created_at     timestamptz not null default now(),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete cascade,
  foreign key (household_id, account_id) references public.accounts (household_id, id)
);

create index ledger_entries_account_idx on public.ledger_entries (account_id);

create index ledger_entries_transaction_idx on public.ledger_entries (transaction_id);

create view public.v_account_balances with (security_invoker = true) as
select a.id as account_id, a.household_id, a.name, a.account_type, a.institution,
       a.owner_user_id, a.is_active, a.include_in_net_worth, a.opening_balance,
       a.opening_balance + coalesce(sum(le.amount) filter (where not t.is_void), 0) as current_balance
from public.accounts a
left join public.ledger_entries le on le.account_id = a.id
left join public.transactions t on t.id = le.transaction_id
group by a.id;
```

**Logika.**
- `Saldo = opening_balance + Σ ledger_entries.amount` untuk transaksi yang tidak di-void.
- Transaksi bertanggal **sebelum** `opening_balance_date` ditolak, karena akan menghitung ganda saldo awal.
- Rekening nonaktif tidak bisa dipakai untuk transaksi baru, tetapi riwayatnya tetap ada. Rekening yang sudah punya mutasi tidak bisa dihapus (FK).
- Rekening `credit_card` boleh bersaldo negatif. Di Net Worth, saldo negatif dihitung sebagai kewajiban.
- Phase 1 hanya mendukung **IDR**. Rekening dengan mata uang lain (mis. Wise USD) ditolak oleh RPC sampai multi-currency dirancang.
- **Rekonsiliasi:** `post_balance_adjustment(account, saldo_sebenarnya, tanggal)` mencatat selisih sebagai transaksi `adjustment` yang tercatat di audit log.

**Kriteria penerimaan.** ✅ Saldo BCA Suami Rp5.000.000 + gaji Rp12.500.000 − sabun Rp50.000 − tarik tunai Rp1.000.000 + refund Rp20.000 = Rp16.470.000. ✅ Transfer internal tidak mengubah total saldo. ✅ Rekonsiliasi kas berjalan.

## C3. Kategori & subkategori

**Fungsional.** Kategori dua tingkat yang sepenuhnya bisa dibuat, diubah, diurutkan, diarsipkan, dan dihapus oleh pengguna (selama belum dipakai). Total subkategori otomatis masuk ke kategori induk.

**Tabel.**

```sql
create type public.category_kind     as enum ('income', 'expense', 'savings');

create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  parent_id    uuid,
  kind         public.category_kind not null,
  name         text not null check (char_length(name) between 1 and 60),
  is_essential boolean not null default false,  -- kebutuhan wajib (Emergency Fund Planner); dibaca dari kategori induk
  icon         text,
  color        text,
  sort_order   integer not null default 0,
  is_archived  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, parent_id) references public.categories (household_id, id),
  check (parent_id is null or parent_id <> id)
);

create unique index categories_unique_name on public.categories
  (household_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));

create index categories_parent_idx on public.categories (household_id, parent_id);
```

**Logika.**
- Trigger `tg_categories_guard` memastikan subkategori hanya satu tingkat dan bertipe sama dengan induknya.
- `is_essential` diatur di **kategori induk** dan menentukan pengeluaran wajib untuk Emergency Fund Planner dan Health Score. Subkategori mewarisi nilai induknya.
- Kategori yang sudah dipakai transaksi tidak bisa dihapus (FK), sehingga UI menawarkan **arsip**. Kategori yang diarsipkan disembunyikan dari form transaksi baru tetapi tetap muncul di laporan lama.
- Nama kategori unik per induk, tanpa membedakan huruf besar dan kecil.

**Kriteria penerimaan.** ✅ Subkategori tingkat ketiga ditolak. ✅ Pengeluaran subkategori (Wi-Fi + Listrik) terakumulasi ke induk (Kebutuhan Rumah).

## C4. Transaksi: pemasukan, pengeluaran, transfer, refund, penyesuaian

**Fungsional.** Satu alur input dengan tab Spent / Income / Transfer. Field yang ditampilkan menyesuaikan jenis transaksi.

**Tabel.**

```sql
create type public.txn_type          as enum (
  'income', 'expense', 'transfer', 'refund',
  'savings_contribution', 'savings_withdrawal',
  'loan_received', 'loan_given', 'loan_repayment', 'loan_collection',
  'adjustment'
);

create type public.txn_source        as enum ('manual', 'import', 'bill', 'loan', 'goal', 'system');

create table public.transactions (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  budget_period_id   uuid,
  type               public.txn_type not null,
  amount             numeric(18,2) not null check (amount > 0),  -- selalu positif; arah ada di ledger_entries
  transaction_date   date not null,
  category_id        uuid,
  description        text,
  note               text,
  paid_by            uuid references auth.users (id) on delete set null,
  source             public.txn_source not null default 'manual',
  refund_of_id       uuid,
  import_fingerprint text,
  is_void            boolean not null default false,
  void_reason        text,
  voided_at          timestamptz,
  voided_by          uuid references auth.users (id),
  created_by         uuid not null references auth.users (id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, budget_period_id) references public.budget_periods (household_id, id) on delete set null (budget_period_id),
  foreign key (household_id, category_id) references public.categories (household_id, id),
  foreign key (household_id, refund_of_id) references public.transactions (household_id, id)
);

create index transactions_household_date_idx on public.transactions (household_id, transaction_date desc);

create index transactions_period_category_idx on public.transactions (budget_period_id, category_id) where not is_void;

create unique index transactions_import_fingerprint_uq on public.transactions (household_id, import_fingerprint)
  where import_fingerprint is not null and not is_void;

alter table public.transactions add column loan_id uuid;

alter table public.transactions add foreign key (household_id, loan_id)
  references public.loans (household_id, id) on delete set null (loan_id);
```

**Jenis transaksi dan dampaknya.**

| `type` | Leg ledger | Masuk anggaran? | Masuk pemasukan? | Dibuat oleh |
|---|---|---|---|---|
| `income` | + rekening tujuan | Tidak | **Ya** | `post_transaction` |
| `expense` | − rekening sumber | **Ya** (kategori) | Tidak | `post_transaction`, `mark_bill_paid`, import |
| `refund` | + rekening | Mengurangi realisasi kategori | Tidak | `post_transaction` (opsional `refund_of_id`) |
| `transfer` | − asal, + tujuan (total 0) | Tidak | Tidak | `post_transaction`, import |
| `savings_contribution` / `savings_withdrawal` | − asal, + rekening tabungan | Realisasi pos tabungan (lewat kontribusi) | Tidak | `contribute_to_goal` |
| `loan_received` / `loan_given` | ± rekening | Tidak | Tidak (bukan pendapatan) | `record_loan_disbursement` |
| `loan_repayment` | − rekening | **Ya** (kategori Cicilan) | Tidak | `record_loan_payment` |
| `loan_collection` | + rekening | Tidak | Tidak | `record_loan_payment` (piutang) |
| `adjustment` | ± rekening | Tidak | Tidak | `post_balance_adjustment` |

**Contoh RPC (pola yang dipakai semua mutasi uang):**

```sql
create or replace function public.post_transaction(
  p_household_id     uuid,
  p_type             public.txn_type,
  p_amount           numeric,
  p_transaction_date date,
  p_account_id       uuid,
  p_category_id      uuid default null,
  p_to_account_id    uuid default null,
  p_description      text default null,
  p_note             text default null,
  p_paid_by          uuid default null,
  p_refund_of_id     uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform public._assert_member(p_household_id);

  if p_type = 'income' then
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, p_category_id,
              p_description, p_note, p_paid_by, 'manual', 'income');
    perform public._add_leg(v_id, p_household_id, p_account_id, p_amount, p_transaction_date);

  elsif p_type = 'expense' then
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, p_category_id,
              p_description, p_note, p_paid_by, 'manual', 'expense');
    perform public._add_leg(v_id, p_household_id, p_account_id, -p_amount, p_transaction_date);

  elsif p_type = 'refund' then
    if p_refund_of_id is not null and not exists (
        select 1 from public.transactions t
        where t.id = p_refund_of_id and t.household_id = p_household_id
          and t.type = 'expense' and not t.is_void) then
      raise exception 'Transaksi asal refund tidak valid';
    end if;
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, p_category_id,
              p_description, p_note, p_paid_by, 'manual', 'expense');
    update public.transactions set refund_of_id = p_refund_of_id where id = v_id;
    perform public._add_leg(v_id, p_household_id, p_account_id, p_amount, p_transaction_date);

  elsif p_type = 'transfer' then
    if p_to_account_id is null or p_to_account_id = p_account_id then
      raise exception 'Rekening tujuan transfer wajib diisi dan berbeda dari rekening asal';
    end if;
    v_id := public._create_txn(p_household_id, p_type, p_amount, p_transaction_date, null,
              p_description, p_note, p_paid_by, 'manual');
    perform public._add_leg(v_id, p_household_id, p_account_id, -p_amount, p_transaction_date);
    perform public._add_leg(v_id, p_household_id, p_to_account_id, p_amount, p_transaction_date);

  else
    raise exception 'Tipe % dicatat lewat fitur khususnya (tabungan, pinjaman, atau penyesuaian saldo)', p_type;
  end if;

  return v_id;
end $$;
```

**RPC lain.** `void_transaction(id, alasan)` memakai soft-cancel: tagihan terkait kembali menjadi belum dibayar dan pinjaman yang sudah lunas kembali aktif. `post_balance_adjustment(account, saldo, tanggal, catatan)`.

**Validasi di RPC.** Nominal harus lebih dari 0. Jenis kategori harus cocok (pemasukan tidak boleh memakai kategori pengeluaran). Rekening harus aktif dan milik household. Pembayar harus anggota. Periode harus belum ditutup.

**Kriteria penerimaan.** ✅ Klien tidak bisa insert langsung ke `transactions`. ✅ Kategori yang tidak cocok ditolak. ✅ Void menghapus pengaruh transaksi dari saldo dan realisasi. ✅ Refund mengurangi realisasi kategori.

## C5. Periode anggaran & alokasi otomatis

**Fungsional.** Pemasukan periode dibagi ke kategori dengan empat metode: persentase, nominal tetap, sisa dana, dan prioritas.

**Tabel dan view.**

```sql
create type public.period_status     as enum ('draft', 'active', 'closed');

create type public.allocation_method as enum ('percentage', 'fixed', 'remainder');

create table public.budget_periods (
  id               uuid primary key default gen_random_uuid(),
  household_id     uuid not null references public.households (id) on delete cascade,
  name             text not null,
  start_date       date not null,
  end_date         date not null,
  status           public.period_status not null default 'draft',
  allocated_income numeric(18,2) not null default 0,  -- basis pemasukan saat alokasi terakhir dijalankan
  closed_at        timestamptz,
  closed_by        uuid references auth.users (id),
  created_at       timestamptz not null default now(),
  unique (household_id, id),
  check (end_date >= start_date),
  exclude using gist (household_id with =, daterange(start_date, end_date, '[]') with &&)
);

create table public.allocation_rules (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  category_id    uuid not null,
  method         public.allocation_method not null,
  value          numeric(18,4),           -- persen (0–100], nominal Rupiah, atau bobot sisa dana
  priority       smallint not null default 100,  -- angka kecil = didanai lebih dulu
  effective_from date not null,
  effective_to   date,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete cascade,
  check (   (method = 'percentage' and value > 0 and value <= 100)
         or (method = 'fixed'      and value >= 0)
         or (method = 'remainder'  and coalesce(value, 1) > 0)),
  check (effective_to is null or effective_to >= effective_from)
);

create unique index allocation_rules_one_open_rule on public.allocation_rules (category_id)
  where is_active and effective_to is null;

create table public.budget_allocations (
  id               uuid primary key default gen_random_uuid(),
  household_id     uuid not null references public.households (id) on delete cascade,
  budget_period_id uuid not null,
  category_id      uuid not null,
  planned_amount   numeric(18,2) not null check (planned_amount >= 0),
  source           text not null default 'rule' check (source in ('rule', 'manual', 'carry_over')),
  rule_snapshot    jsonb,                    -- salinan aturan + basis pemasukan saat dihitung
  is_funded        boolean not null default true,  -- false = tidak tertutup pemasukan (over budget)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (budget_period_id, category_id),
  foreign key (household_id, budget_period_id) references public.budget_periods (household_id, id) on delete cascade,
  foreign key (household_id, category_id) references public.categories (household_id, id)
);

create view public.v_budget_vs_actual with (security_invoker = true) as
with spend as (
  select s.household_id, s.budget_period_id, s.category_id, s.spent
  from public.v_category_spend s
  union all
  -- tabungan: realisasi dari kontribusi tujuan (tidak dihitung ganda sebagai pengeluaran)
  select gc.household_id, p.id, g.category_id, gc.amount
  from public.goal_contributions gc
  join public.savings_goals g on g.id = gc.goal_id
  join public.budget_periods p on p.household_id = gc.household_id
       and gc.contribution_date between p.start_date and p.end_date
  left join public.transactions t on t.id = gc.transaction_id
  where g.category_id is not null and (t.id is null or not t.is_void)
),
rolled as (
  select s.budget_period_id, s.category_id, s.spent from spend s
  union all
  select s.budget_period_id, c.parent_id, s.spent
  from spend s join public.categories c on c.id = s.category_id
  where c.parent_id is not null
)
select a.id as allocation_id, a.household_id, a.budget_period_id, a.category_id,
       c.name as category_name, c.parent_id, c.kind, a.planned_amount, a.is_funded,
       coalesce(sum(r.spent), 0) as actual_amount,
       a.planned_amount - coalesce(sum(r.spent), 0) as remaining_amount,
       case when a.planned_amount > 0
            then round(100 * coalesce(sum(r.spent), 0) / a.planned_amount, 1) end as pct_used,
       case when coalesce(sum(r.spent), 0) > a.planned_amount then 'over'
            when a.planned_amount > 0 and coalesce(sum(r.spent), 0) >= 0.8 * a.planned_amount then 'warning'
            else 'ok' end as status
from public.budget_allocations a
join public.categories c on c.id = a.category_id
left join rolled r on r.budget_period_id = a.budget_period_id and r.category_id = a.category_id
group by a.id, c.id;

create view public.v_period_summary with (security_invoker = true) as
select p.id as budget_period_id, p.household_id, p.name, p.start_date, p.end_date, p.status,
       coalesce(inc.total, 0)                         as total_income,
       coalesce(al.total, 0)                          as total_planned,
       coalesce(inc.total, 0) - coalesce(al.total, 0) as unallocated,  -- negatif = kekurangan dana
       coalesce(sp.total, 0)                          as total_spent,
       coalesce(sv.total, 0)                          as total_saved
from public.budget_periods p
left join lateral (
  select sum(t.amount) as total from public.transactions t
  where t.household_id = p.household_id and t.type = 'income' and not t.is_void
    and t.transaction_date between p.start_date and p.end_date) inc on true
left join lateral (
  select sum(a.planned_amount) as total from public.budget_allocations a
  join public.categories c on c.id = a.category_id
  where a.budget_period_id = p.id and c.parent_id is null) al on true
left join lateral (
  select sum(s.spent) as total from public.v_category_spend s
  where s.budget_period_id = p.id) sp on true
left join lateral (
  select sum(gc.amount) as total from public.goal_contributions gc
  left join public.transactions t on t.id = gc.transaction_id
  where gc.household_id = p.household_id and (t.id is null or not t.is_void)
    and gc.contribution_date between p.start_date and p.end_date) sv on true;
```

**Algoritma `allocate_budget_period(period_id, mode)`.**

1. Hitung total pemasukan periode (`type = 'income'`, tidak termasuk pencairan pinjaman).
2. Mode **`recalculate`**: hapus alokasi bersumber `rule`. Alokasi `manual` dan `carry_over` dipertahankan.
   Mode **`incremental`**: hanya **selisih pemasukan baru** (`pemasukan − allocated_income`) yang dialokasikan ke aturan persentase dan sisa dana. Nominal tetap tidak berubah.
3. Proses aturan `fixed` dan `percentage` urut `priority`: `nominal = value` atau `round(pemasukan × value / 100)`.
4. Sisa dana = `max(pemasukan − Σ alokasi induk, 0)`, dibagi ke aturan `remainder` sesuai bobot. Selisih pembulatan masuk ke aturan terakhir.
5. Tandai `is_funded` dengan kumulatif urut prioritas (alokasi manual dihitung lebih dulu). Kategori yang melewati total pemasukan ditandai `false`.
6. Simpan `allocated_income` dan `rule_snapshot` per alokasi.

**Aturan (ditegakkan di database).**
- Total persentase aktif tidak boleh melebihi 100% (trigger).
- Aturan hanya untuk kategori induk bertipe pengeluaran atau tabungan.
- Satu aturan terbuka per kategori. Perubahan aturan memakai `effective_from` baru, sehingga periode lama tetap memakai snapshot.
- Jika alokasi melebihi pemasukan, `v_period_summary.unallocated` menjadi **negatif** dan kategori terakhir `is_funded = false`. Tidak ada pengurangan diam-diam.
- Realisasi anggaran memakai basis kas: `expense + loan_repayment − refund` per kategori, ditambah kontribusi tabungan untuk kategori bertipe `savings`.

**Contoh (sama dengan tabel di chat, ✅ hasil uji):**

| Kategori | Aturan | Prioritas | Alokasi |
|---|---|---:|---:|
| Kontrakan | fixed Rp2.000.000 | 1 | Rp2.000.000 |
| Kebutuhan Rumah | fixed Rp1.000.000 | 1 | Rp1.000.000 |
| Makanan | 20% | 2 | Rp2.500.000 |
| Kebutuhan WC | fixed Rp300.000 | 2 | Rp300.000 |
| Transportasi | fixed Rp700.000 | 2 | Rp700.000 |
| Orang tua | fixed Rp1.000.000 | 3 | Rp1.000.000 |
| Tabungan | 24% | 4 | Rp3.000.000 |
| Dana fleksibel | remainder | 5 | Rp2.000.000 |
| **Total** | | | **Rp12.500.000** |

Bonus Rp1.000.000 dengan mode `incremental` menghasilkan Makanan +Rp200.000, Tabungan +Rp240.000, dan Dana fleksibel +Rp560.000. Pos nominal tetap tidak berubah. ✅

**Siklus periode.**
- Job `ensure_budget_periods` membuat periode berjalan setiap hari sesuai `period_start_day` (idempoten).
- Exclusion constraint mencegah periode yang tumpang tindih.
- Transaksi yang dibuat sebelum periodenya ada akan ditautkan otomatis saat periode dibuat.
- `close_budget_period` mengunci periode dan menyimpan snapshot Health Score. Periode yang sudah ditutup **tidak bisa dibuka kembali**.
- Sisa anggaran di akhir bulan (bawa ke bulan berikutnya, pindah ke tabungan, atau ke dana fleksibel) diterapkan sebagai alokasi `carry_over` di periode berikutnya atau sebagai kontribusi tujuan.

**Kriteria penerimaan.** ✅ Total alokasi sama dengan pemasukan. ✅ Batas 100% ditegakkan. ✅ Kekurangan dana terlihat. ✅ Periode tumpang tindih ditolak. ✅ Posting ke periode tertutup ditolak. ✅ Periode tertutup tidak bisa dibuka kembali.

## C6. Financial Goals (tabungan)

**Fungsional.** Tujuan seperti dana darurat, biaya menikah, DP rumah, kendaraan, pendidikan, dan liburan, lengkap dengan target, saldo terkumpul, target tanggal, kontribusi bulanan, progres, dan estimasi waktu.

**Tabel dan view.**

```sql
create type public.goal_type         as enum ('emergency_fund', 'wedding', 'house_down_payment', 'vehicle', 'education', 'vacation', 'other');

create table public.savings_goals (
  id                        uuid primary key default gen_random_uuid(),
  household_id              uuid not null references public.households (id) on delete cascade,
  name                      text not null,
  goal_type                 public.goal_type not null default 'other',
  target_amount             numeric(18,2) not null check (target_amount > 0),
  target_date               date,
  monthly_contribution_plan numeric(18,2) check (monthly_contribution_plan >= 0),
  linked_account_id         uuid,   -- rekening tempat dana disimpan (opsional)
  category_id               uuid,   -- kategori 'savings' untuk realisasi anggaran
  status                    text not null default 'active' check (status in ('active', 'achieved', 'paused', 'archived')),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, linked_account_id) references public.accounts (household_id, id) on delete set null (linked_account_id),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete set null (category_id)
);

create unique index savings_goals_one_emergency_fund on public.savings_goals (household_id)
  where goal_type = 'emergency_fund' and status <> 'archived';

create table public.goal_contributions (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households (id) on delete cascade,
  goal_id           uuid not null,
  transaction_id    uuid,             -- null = penyisihan virtual tanpa perpindahan rekening
  amount            numeric(18,2) not null check (amount <> 0),  -- negatif = penarikan
  contribution_date date not null,
  note              text,
  created_by        uuid not null references auth.users (id),
  created_at        timestamptz not null default now(),
  foreign key (household_id, goal_id) references public.savings_goals (household_id, id) on delete cascade,
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);

create index goal_contributions_goal_idx on public.goal_contributions (goal_id, contribution_date);

create view public.v_goal_progress with (security_invoker = true) as
select g.id as goal_id, g.household_id, g.name, g.goal_type, g.status, g.target_amount, g.target_date,
       g.monthly_contribution_plan, g.linked_account_id,
       coalesce(c.collected, 0) as collected_amount,
       greatest(g.target_amount - coalesce(c.collected, 0), 0) as remaining_amount,
       round(100 * coalesce(c.collected, 0) / g.target_amount, 1) as progress_pct,
       case when g.monthly_contribution_plan > 0
            then ceil(greatest(g.target_amount - coalesce(c.collected, 0), 0) / g.monthly_contribution_plan)::int
       end as months_to_target
from public.savings_goals g
left join lateral (
  select sum(gc.amount) as collected
  from public.goal_contributions gc
  left join public.transactions t on t.id = gc.transaction_id
  where gc.goal_id = g.id and (t.id is null or not t.is_void)) c on true;
```

**Logika `contribute_to_goal(goal, nominal, tanggal, dari_rekening?)`.**
- Jika tujuan memiliki `linked_account_id` dan pengguna memilih rekening asal yang berbeda, dibuat transaksi `savings_contribution` dengan dua leg (asal −, tujuan +) ditambah baris kontribusi.
- Jika tidak, kontribusi bersifat **virtual** (penyisihan tanpa perpindahan rekening). Hanya baris kontribusi yang dibuat.
- Nominal negatif berarti penarikan. Status otomatis menjadi `achieved` saat target tercapai.
- Kontribusi masuk ke realisasi pos tabungan **satu kali** dan tidak dihitung sebagai pengeluaran konsumtif.
- Hanya boleh ada satu tujuan bertipe `emergency_fund` per household (dipakai oleh C12).

**Kriteria penerimaan.** ✅ Transfer ke tabungan tidak terhitung ganda. ✅ Progres benar (Rp20.000.000 dari Rp41.700.000). ✅ Kontribusi di periode tertutup ditolak.

## C7. Loans (utang & piutang)

**Fungsional.** Utang (*borrowed*) dan piutang (*lent*), dengan pokok, bunga, tenor, jadwal cicilan, jatuh tempo, sisa pokok, riwayat pembayaran, dan pengingat.

**Tabel dan view.**

```sql
create type public.loan_direction    as enum ('borrowed', 'lent');

create type public.loan_kind         as enum ('mortgage', 'vehicle', 'personal', 'credit_card', 'family', 'other');

create type public.interest_method   as enum ('none', 'flat', 'annuity', 'custom');

create type public.loan_status       as enum ('active', 'paid_off', 'archived');

create table public.loans (
  id                      uuid primary key default gen_random_uuid(),
  household_id            uuid not null references public.households (id) on delete cascade,
  name                    text not null,
  direction               public.loan_direction not null,   -- borrowed = utang, lent = piutang
  kind                    public.loan_kind not null default 'other',
  counterparty            text,
  principal_amount        numeric(18,2) not null check (principal_amount > 0),  -- pokok saat mulai dilacak
  interest_method         public.interest_method not null default 'none',
  annual_interest_rate    numeric(7,4) check (annual_interest_rate >= 0),
  tenor_months            smallint check (tenor_months between 1 and 600),
  start_date              date not null,
  first_due_date          date,
  default_account_id      uuid,
  installment_category_id uuid,   -- kategori anggaran cicilan (pengeluaran rutin)
  interest_category_id    uuid,   -- kategori beban bunga untuk laporan
  status                  public.loan_status not null default 'active',
  notes                   text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, default_account_id) references public.accounts (household_id, id) on delete set null (default_account_id),
  foreign key (household_id, installment_category_id) references public.categories (household_id, id) on delete set null (installment_category_id),
  foreign key (household_id, interest_category_id) references public.categories (household_id, id) on delete set null (interest_category_id),
  check (interest_method in ('none', 'custom') or annual_interest_rate is not null),
  check (interest_method = 'custom' or tenor_months is not null)
);

create table public.loan_installments (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  loan_id        uuid not null,
  installment_no smallint not null check (installment_no > 0),
  due_date       date not null,
  principal_due  numeric(18,2) not null check (principal_due >= 0),
  interest_due   numeric(18,2) not null default 0 check (interest_due >= 0),
  unique (household_id, id),
  unique (loan_id, installment_no),
  foreign key (household_id, loan_id) references public.loans (household_id, id) on delete cascade
);

create table public.loan_payments (
  id               uuid primary key default gen_random_uuid(),
  household_id     uuid not null references public.households (id) on delete cascade,
  loan_id          uuid not null,
  installment_id   uuid,
  transaction_id   uuid not null unique,
  payment_date     date not null,
  principal_amount numeric(18,2) not null default 0 check (principal_amount >= 0),
  interest_amount  numeric(18,2) not null default 0 check (interest_amount >= 0),
  note             text,
  created_by       uuid not null references auth.users (id),
  created_at       timestamptz not null default now(),
  check (principal_amount + interest_amount > 0),
  foreign key (household_id, loan_id) references public.loans (household_id, id) on delete cascade,
  foreign key (household_id, installment_id) references public.loan_installments (household_id, id) on delete set null (installment_id),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete cascade
);

create index loan_payments_loan_idx on public.loan_payments (loan_id);

create view public.v_loan_installment_status with (security_invoker = true) as
select i.id as installment_id, i.household_id, i.loan_id, i.installment_no, i.due_date,
       i.principal_due, i.interest_due, i.principal_due + i.interest_due as total_due,
       coalesce(p.paid, 0) as total_paid,
       case when coalesce(p.paid, 0) >= i.principal_due + i.interest_due then 'paid'
            when i.due_date < public.household_today(i.household_id) then 'overdue'
            when coalesce(p.paid, 0) > 0 then 'partial'
            else 'scheduled' end as status
from public.loan_installments i
left join lateral (
  select sum(lp.principal_amount + lp.interest_amount) as paid
  from public.loan_payments lp join public.transactions t on t.id = lp.transaction_id
  where lp.installment_id = i.id and not t.is_void) p on true;

create view public.v_loan_summary with (security_invoker = true) as
select l.id as loan_id, l.household_id, l.name, l.direction, l.kind, l.status, l.counterparty,
       l.principal_amount,
       coalesce(pp.principal_paid, 0) as principal_paid,
       coalesce(pp.interest_paid, 0)  as interest_paid,
       l.principal_amount - coalesce(pp.principal_paid, 0) as outstanding_principal,
       round(100 * coalesce(pp.principal_paid, 0) / l.principal_amount, 1) as progress_pct,
       nx.due_date as next_due_date,
       nx.total_due - nx.total_paid as next_due_amount,
       coalesce(nx.status = 'overdue', false) as is_overdue
from public.loans l
left join lateral (
  select sum(lp.principal_amount) as principal_paid, sum(lp.interest_amount) as interest_paid
  from public.loan_payments lp join public.transactions t on t.id = lp.transaction_id
  where lp.loan_id = l.id and not t.is_void) pp on true
left join lateral (
  select s.due_date, s.total_due, s.total_paid, s.status
  from public.v_loan_installment_status s
  where s.loan_id = l.id and s.status <> 'paid'
  order by s.installment_no limit 1) nx on true;
```

**Jadwal cicilan (`generate_loan_schedule`).** `r = bunga_tahunan / 12 / 100`, `n = tenor`, `P = pokok`.

| Metode | Cicilan per bulan | Bunga bulan ke-k | Pokok bulan ke-k |
|---|---|---|---|
| `annuity` | `P × r / (1 − (1 + r)^−n)` | `sisa_pokok × r` | `cicilan − bunga` |
| `flat` | `P / n + P × r` | `P × r` | `P / n` |
| `none` | `P / n` | 0 | `P / n` |
| `custom` | diisi manual oleh pengguna | | |

Pembulatan ke Rupiah. Cicilan terakhir menyerap selisih pembulatan sehingga total pokok sama persis dengan `P` ✅. Untuk pinjaman lama (mis. KPR yang sudah berjalan), isi `principal_amount` dengan **sisa pokok saat mulai dilacak** dan tenor dengan sisa bulan.

**Pembayaran (`record_loan_payment`).**
- Satu pembayaran menghasilkan satu transaksi kas dan satu `loan_payments`, dengan **pokok dan bunga dipisah**.
- Utang: transaksi `loan_repayment` (kas keluar, masuk anggaran kategori Cicilan). Bunga tercatat di `interest_amount` untuk laporan beban bunga dan tidak mengurangi pokok.
- Piutang: transaksi `loan_collection` (kas masuk, bukan pendapatan).
- Pembayaran pokok yang melebihi sisa pokok ditolak ✅. Saat sisa pokok mencapai 0, status otomatis `paid_off`. Jika pembayarannya di-void, status kembali `active` ✅.
- Pencairan (`record_loan_disbursement`) menambah atau mengurangi saldo, tetapi **bukan** pemasukan atau pengeluaran ✅, dan hanya boleh sekali ✅.

**Kartu Loans.** Data diambil dari `v_loan_summary`: sisa pokok, cicilan berikutnya, jatuh tempo berikutnya, progres, dan status (termasuk `is_overdue`).

## C8. Bank Statement Import

**Fungsional.** Impor mutasi hasil export rekening bank (mis. BCA) dalam format CSV dan XLSX, keduanya di V2. PDF menyusul di versi lanjutan.

**Tabel.**

```sql
create table public.statement_imports (
  id                        uuid primary key default gen_random_uuid(),
  household_id              uuid not null references public.households (id) on delete cascade,
  account_id                uuid not null,
  original_filename         text not null,
  file_type                 text not null check (file_type in ('csv', 'xlsx', 'pdf')),
  file_sha256               text not null,          -- file mentah tidak disimpan, hanya hash-nya
  column_mapping            jsonb not null,
  statement_start           date,
  statement_end             date,
  statement_closing_balance numeric(18,2),
  status                    text not null default 'draft' check (status in ('draft', 'ready', 'committed', 'cancelled')),
  total_rows                integer not null default 0,
  imported_rows             integer not null default 0,
  skipped_rows              integer not null default 0,
  failed_rows               integer not null default 0,
  created_by                uuid not null references auth.users (id),
  created_at                timestamptz not null default now(),
  committed_at              timestamptz,
  unique (household_id, id),
  foreign key (household_id, account_id) references public.accounts (household_id, id) on delete cascade
);

create table public.statement_import_rows (
  id                     uuid primary key default gen_random_uuid(),
  household_id           uuid not null references public.households (id) on delete cascade,
  statement_import_id    uuid not null,
  row_number             integer not null,
  transaction_date       date not null,
  description            text not null,
  debit_amount           numeric(18,2) not null default 0 check (debit_amount >= 0),
  credit_amount          numeric(18,2) not null default 0 check (credit_amount >= 0),
  running_balance        numeric(18,2),
  reference_number       text,
  fingerprint            text,
  duplicate_status       text not null default 'new' check (duplicate_status in ('new', 'possible_duplicate', 'already_imported')),
  matched_transaction_id uuid,
  suggested_category_id  uuid,
  selected_category_id   uuid,
  row_kind               text not null default 'auto' check (row_kind in ('auto', 'expense', 'income', 'transfer', 'ignore')),
  transfer_account_id    uuid,
  selected               boolean not null default true,
  import_status          text not null default 'pending' check (import_status in ('pending', 'imported', 'skipped', 'failed')),
  error                  text,
  transaction_id         uuid,
  unique (statement_import_id, row_number),
  check ((debit_amount > 0) <> (credit_amount > 0)),   -- tepat satu sisi terisi
  foreign key (household_id, statement_import_id) references public.statement_imports (household_id, id) on delete cascade,
  foreign key (household_id, matched_transaction_id) references public.transactions (household_id, id) on delete set null (matched_transaction_id),
  foreign key (household_id, suggested_category_id) references public.categories (household_id, id) on delete set null (suggested_category_id),
  foreign key (household_id, selected_category_id) references public.categories (household_id, id) on delete set null (selected_category_id),
  foreign key (household_id, transfer_account_id) references public.accounts (household_id, id) on delete set null (transfer_account_id),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);

create table public.categorization_rules (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  match_type   text not null default 'contains' check (match_type in ('contains', 'starts_with', 'equals')),
  pattern      text not null check (char_length(pattern) between 2 and 100),
  category_id  uuid not null,
  applies_to   text not null default 'debit' check (applies_to in ('debit', 'credit', 'both')),
  priority     smallint not null default 100,
  is_active    boolean not null default true,
  hit_count    integer not null default 0,
  created_at   timestamptz not null default now(),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete cascade
);
```

**Alur teknis.**

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (Web Worker)
  participant N as Next.js Server Action
  participant S as Supabase (RLS + RPC)
  B->>B: Pilih rekening, baca file CSV/XLSX lokal (Papa Parse / SheetJS)
  B->>B: Terapkan mapping kolom (preset bank, bisa diubah) → baris ternormalisasi
  B->>N: Kirim metadata + baris (JSON), hash SHA-256 file
  N->>N: Validasi Zod (tanggal, debit XOR kredit, maks 5.000 baris)
  N->>S: insert statement_imports + statement_import_rows (batch 500)
  N->>S: rpc prepare_statement_import(import_id)
  S-->>B: Status duplikat, saran kategori, ringkasan
  B->>B: Pengguna memilih baris, kategori, menandai transfer
  B->>N: Konfirmasi
  N->>S: rpc commit_statement_import(import_id)
  S-->>B: Berhasil / dilewati / gagal + selisih saldo
```

**Keputusan desain.**
- **File mentah tidak pernah diunggah.** Parsing dilakukan di browser, dan server hanya menerima baris hasil mapping serta hash file. Cara ini menghindari batas body Vercel Functions (4,5 MB secara default) dan memenuhi prinsip "hapus file sementara".
- **Mapping kolom** disimpan di `column_mapping` dan dipakai ulang untuk import berikutnya di rekening yang sama. Preset bank hanya titik awal, karena format export bisa berbeda antarbank dan antarversi.
- **Fingerprint** = `sha256(rekening | tanggal | debit | kredit | deskripsi ternormalisasi | ref)` ditambah `#n` (urutan kemunculan baris identik di file). Dua transaksi kopi yang sama di hari yang sama tetap dianggap dua transaksi ✅, sementara file yang tumpang tindih terdeteksi ✅.
- **Status duplikat:** `already_imported` (fingerprint sama dan tidak dipilih), `possible_duplicate` (nominal dan arah sama dengan selisih tanggal ±2 hari di rekening yang sama; tidak dipilih otomatis, pengguna yang memutuskan), dan `new`.
- **Unique index** `(household_id, import_fingerprint)` menjadi pengaman terakhir. Baris yang dipaksa impor ulang gagal per baris ✅.
- **Saran kategori** berasal dari `categorization_rules` (contains, starts_with, equals). Contohnya, `PLN` diarahkan ke Listrik ✅. Saran hanya **mengisi awal** pilihan, dan pengguna tetap meninjau. Baris yang tidak dikenali dibiarkan tanpa kategori.
- **Transfer antar rekening sendiri** ditandai `row_kind = 'transfer'` dengan rekening pasangan, sehingga tidak dihitung sebagai pengeluaran atau pemasukan ✅.
- **Commit** memproses setiap baris secara atomik (subtransaksi). Baris yang gagal dicatat beserta errornya tanpa meninggalkan transaksi setengah jadi, sementara baris lain tetap masuk. Hasilnya berupa ringkasan berhasil, dilewati, dan gagal ✅.
- **Rekonsiliasi:** jika `statement_closing_balance` diisi, hasil commit menampilkan selisih antara saldo dari file dan saldo hasil hitungan. Saldo awal **tidak pernah** diubah untuk menutupi selisih.
- **PDF (V3+)**: perlu parsing di server (Worker atau Edge Function) dan validasi tambahan, karena struktur tabel PDF tidak seragam.

## C9. Secure Document Vault

**Fungsional.** Penyimpanan KTP, KK, akta kelahiran, sertifikat rumah, AJB, STNK/BPKB, buku nikah, polis asuransi, dan dokumen pajak. Mendukung upload PDF/JPG/PNG (termasuk dari kamera HP via `<input capture>`), folder dan subfolder, preview dan download, pencarian, riwayat versi, tanggal terbit dan kedaluwarsa, serta pengingat masa berlaku. Tidak ada matriks hak akses per dokumen.

**Tabel.**

```sql
create type public.document_type     as enum ('ktp', 'kk', 'akta_kelahiran', 'sertifikat_rumah', 'ajb', 'stnk', 'bpkb', 'buku_nikah', 'polis_asuransi', 'pajak', 'lainnya');

create table public.document_folders (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  parent_id    uuid,
  name         text not null check (char_length(name) between 1 and 60),
  created_at   timestamptz not null default now(),
  unique (household_id, id),
  unique nulls not distinct (household_id, parent_id, name),
  foreign key (household_id, parent_id) references public.document_folders (household_id, id)
);

create table public.documents (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  folder_id          uuid,
  title              text not null check (char_length(title) between 1 and 120),
  doc_type           public.document_type not null default 'lainnya',
  subject_name       text,                     -- nama pemilik dokumen (bisa anak/orang tua)
  issued_on          date,
  expires_on         date,
  remind_days_before smallint[] not null default '{60,30,7}',
  tags               text[] not null default '{}',
  current_version_id uuid,
  created_by         uuid not null references auth.users (id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  deleted_at         timestamptz,              -- soft delete; objek R2 dihapus oleh job setelah masa retensi
  unique (household_id, id),
  foreign key (household_id, folder_id) references public.document_folders (household_id, id) on delete set null (folder_id)
);

alter table public.documents add foreign key (current_version_id)
  references public.document_versions (id) on delete set null;

create table public.document_versions (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households (id) on delete cascade,
  document_id       uuid not null,
  version_no        integer not null,
  object_key        text not null unique,   -- kunci objek R2, tidak memuat PII
  status            text not null default 'pending' check (status in ('pending', 'ready', 'rejected')),
  mime_type         text,
  size_bytes        bigint,
  sha256_hex        text,                   -- hash plaintext untuk verifikasi integritas
  enc_alg           text not null default 'AES-256-GCM',
  enc_iv            text,                   -- base64, 12 byte
  enc_wrapped_dek   text,                   -- DEK per versi, dibungkus KEK (AES-KW)
  kek_id            text,                   -- versi KEK untuk rotasi
  original_filename text,
  uploaded_by       uuid not null references auth.users (id),
  created_at        timestamptz not null default now(),
  completed_at      timestamptz,
  purged_at         timestamptz,
  unique (household_id, id),
  unique (document_id, version_no),
  foreign key (household_id, document_id) references public.documents (household_id, id) on delete cascade
);

create table public.transaction_attachments (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  transaction_id  uuid not null,
  object_key      text not null unique,
  mime_type       text not null,
  size_bytes      bigint not null,
  enc_iv          text not null,
  enc_wrapped_dek text not null,
  kek_id          text not null,
  created_by      uuid not null references auth.users (id),
  created_at      timestamptz not null default now(),
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete cascade
);
```

**Desain enkripsi (envelope encryption).**

| Komponen | Lokasi | Keterangan |
|---|---|---|
| File plaintext | Hanya di memori Worker | Tidak pernah disimpan |
| **DEK** (Data Encryption Key) | Dibuat per versi dokumen | AES-256-GCM, IV acak 12 byte |
| Ciphertext | Cloudflare R2, bucket privat | Kunci objek `hh/<hid>/doc/<docId>/<versionId>` (tanpa PII) |
| **Wrapped DEK** dan IV | `document_versions` di Supabase | DEK dibungkus KEK dengan AES-KW |
| **KEK** (Key Encryption Key) | Secret Worker (`VAULT_KEK_<versi>`) atau Cloudflare Secrets Store | `kek_id` dicatat per versi untuk rotasi |

Rotasi KEK dilakukan dengan menambah `VAULT_KEK_v2`. Upload baru memakai v2, lalu job membuka bungkus DEK lama dan membungkusnya ulang dengan v2. Hanya DEK yang dibungkus ulang; file tidak perlu dienkripsi ulang.

**Alur upload.**

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (sesi login)
  participant W as Worker vault-api
  participant S as Supabase RPC
  participant R as R2
  B->>W: POST /v1/documents (multipart, Authorization: Bearer JWT)
  W->>W: Verifikasi JWT via JWKS, ukuran ≤ 20 MB, magic bytes PDF/JPEG/PNG
  W->>S: vault_begin_upload (pakai JWT pengguna → RLS berlaku)
  S-->>W: document_id, version_id, object_key
  W->>W: SHA-256 plaintext, buat DEK, enkripsi AES-256-GCM, bungkus DEK dengan KEK
  W->>R: PUT object_key (ciphertext, application/octet-stream)
  W->>S: vault_complete_upload (mime, ukuran, sha256, iv, wrapped DEK, kek_id)
  W-->>B: 201 { documentId, versionId }
```

Download: `GET /v1/versions/:id` → `vault_authorize_download` (memeriksa keanggotaan dan **mencatat di audit log** ✅) → ambil dari R2 → buka bungkus DEK → dekripsi → kirim dengan `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, dan `Content-Disposition`. Browser mengambil file dengan `fetch` + header Authorization lalu menampilkannya lewat blob URL. **Token tidak pernah ditaruh di URL** dan tidak ada link permanen.

```ts
// workers/vault-api/src/crypto.ts (inti enkripsi)
export async function encryptFile(plain: ArrayBuffer, kekRaw: ArrayBuffer) {
  const dek = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, dek, plain)
  const kek = await crypto.subtle.importKey('raw', kekRaw, 'AES-KW', false, ['wrapKey', 'unwrapKey'])
  const wrapped = await crypto.subtle.wrapKey('raw', dek, kek, 'AES-KW')
  return { cipher, iv: b64(iv), wrappedDek: b64(new Uint8Array(wrapped)) }
}

// workers/vault-api/src/auth.ts
import { createRemoteJWKSet, jwtVerify } from 'jose'
export async function verifyUser(req: Request, env: Env) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '')
  if (!token) throw new HttpError(401)
  const jwks = createRemoteJWKSet(new URL(`${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`))
  const { payload } = await jwtVerify(token, jwks, { issuer: `${env.SUPABASE_URL}/auth/v1` })
  return { token, userId: payload.sub as string }   // token diteruskan ke RPC agar RLS berlaku
}
```

**Kontrol keamanan.**

| Kebutuhan dari chat | Implementasi |
|---|---|
| Private object storage, tanpa public bucket | R2 tanpa domain publik dan tanpa presigned URL jangka panjang. Hanya Worker yang memiliki binding bucket. |
| TLS/HTTPS | Semua host HTTPS. HSTS di `app.` dan `files.` |
| Encryption at rest + envelope encryption | Enkripsi disk dari penyedia, ditambah AES-256-GCM per versi di level aplikasi |
| KMS/HSM | **Celah:** stack ini tidak memiliki KMS/HSM yang melakukan wrap dan unwrap kunci. KEK disimpan sebagai secret Cloudflare (lihat Bagian F). |
| Backend authorization | RLS + RPC dengan `is_household_member()` di database ✅ |
| MFA untuk tindakan sensitif | **Dihapus** atas keputusan produk. Vault cukup dengan sesi login (lihat risiko di Bagian F). |
| Malware scanning | **Celah:** fitur Malicious Uploads Detection di WAF Cloudflare hanya tersedia untuk paket Enterprise sebagai add-on berbayar. Phase 1 memakai allowlist MIME, pengecekan magic bytes, batas 20 MB, file tidak pernah dieksekusi, dan disajikan sebagai attachment dengan `nosniff`. |
| Audit log | Trigger pada `documents` dan `document_versions` serta log download. Kunci terbungkus disembunyikan dari audit ✅. |
| Encrypted backups | Backup Supabase (metadata) dan ciphertext R2 yang memang sudah terenkripsi |
| Pengingat masa berlaku | `queue_due_reminders` (H-60/30/7). Judul notifikasi tidak menyebut nama dokumen ✅. |

Ukuran maksimal 20 MB dipilih karena AES-GCM di WebCrypto memproses seluruh buffer sekaligus, sementara memori isolate Worker dibatasi 128 MB. Foto dari kamera sebaiknya dikompres dan di-*re-encode* di browser sebelum diunggah. Cara ini juga membuang metadata EXIF (mis. lokasi GPS).

**Job Worker (cron harian).** Menghapus objek R2 untuk versi `rejected` (upload yang tidak selesai dalam 1 jam, ditandai oleh `expire_pending_uploads`) dan dokumen yang di-*soft delete* setelah masa retensi, lalu mengisi `purged_at`. Hanya job ini yang memakai secret key Supabase.

## C10. Household Asset Management

**Fungsional.** Pencatatan mobil, motor, rumah, tanah, elektronik, peralatan rumah tangga, dan barang berharga, dengan harga beli, estimasi nilai sekarang, garansi, dokumen terkait, dan catatan perawatan.

**Tabel.**

```sql
create type public.asset_type        as enum ('vehicle', 'property', 'land', 'electronics', 'household_equipment', 'valuables', 'investment', 'other');

create table public.assets (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id) on delete cascade,
  name                 text not null,
  asset_type           public.asset_type not null,
  purchase_price       numeric(18,2) check (purchase_price >= 0),
  purchase_date        date,
  warranty_until       date,
  linked_loan_id       uuid,      -- mis. mobil dengan kredit kendaraan
  linked_document_id   uuid,      -- mis. BPKB / sertifikat di vault
  include_in_net_worth boolean not null default true,
  notes                text,
  is_archived          boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, linked_loan_id) references public.loans (household_id, id) on delete set null (linked_loan_id),
  foreign key (household_id, linked_document_id) references public.documents (household_id, id) on delete set null (linked_document_id)
);

create table public.asset_valuations (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  asset_id     uuid not null,
  valued_on    date not null,
  value        numeric(18,2) not null check (value >= 0),
  source       text not null default 'manual' check (source in ('purchase', 'manual', 'appraisal')),
  note         text,
  created_by   uuid references auth.users (id),
  created_at   timestamptz not null default now(),
  unique (asset_id, valued_on),
  foreign key (household_id, asset_id) references public.assets (household_id, id) on delete cascade
);

create table public.asset_maintenance_logs (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  asset_id       uuid not null,
  performed_on   date not null,
  description    text not null,
  cost           numeric(18,2) check (cost >= 0),
  transaction_id uuid,
  created_at     timestamptz not null default now(),
  foreign key (household_id, asset_id) references public.assets (household_id, id) on delete cascade,
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);
```

**Logika.**
- Nilai aset untuk Net Worth adalah **valuasi terakhir** sampai tanggal acuan, berupa estimasi pasar yang diinput pengguna. Harga beli tidak otomatis dipakai ✅.
- `linked_loan_id` menghubungkan aset dengan kredit yang membiayainya (mis. mobil dengan kredit kendaraan), sehingga aset dan kewajiban tampil berdampingan.
- `linked_document_id` menghubungkan aset ke BPKB atau sertifikat di vault. Dokumen dibuka lewat Worker vault seperti biasa.
- Biaya perawatan bisa ditautkan ke transaksi pengeluaran.

## C11. Net Worth Tracker

**Fungsional.** `Net Worth = Total Assets − Total Liabilities`, dilengkapi grafik bulanan, komposisi aset, dan riwayat valuasi.

**Tabel.**

```sql
create table public.net_worth_snapshots (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households (id) on delete cascade,
  snapshot_date     date not null,
  total_assets      numeric(18,2) not null,
  total_liabilities numeric(18,2) not null,
  net_worth         numeric(18,2) not null,
  breakdown         jsonb not null,
  created_at        timestamptz not null default now(),
  unique (household_id, snapshot_date)
);
```

**Komponen perhitungan (`net_worth(household, tanggal)`).**

| Sisi | Sumber | Catatan |
|---|---|---|
| Aset | Saldo rekening yang positif (bank, e-wallet, tunai, investasi) | Rekening dengan `include_in_net_worth = false` dikecualikan |
| Aset | Valuasi terakhir aset fisik | Per jenis aset |
| Aset | Sisa pokok piutang (`lent`) | |
| Kewajiban | Sisa pokok utang (`borrowed`): KPR, kredit kendaraan, pinjaman pribadi | |
| Kewajiban | Saldo negatif rekening (kartu kredit, overdraft) | |

Saldo tujuan tabungan **tidak** dihitung terpisah karena uangnya sudah ada di saldo rekening, sehingga tidak terhitung ganda. Job `snapshot_net_worth_all` berjalan pada tanggal 1 (WIB) dan menyimpan posisi akhir bulan sebelumnya untuk grafik tren. ✅ Identitas `net_worth = assets − liabilities` terpenuhi, dan kendaraan dinilai Rp200 juta (estimasi), bukan harga beli Rp220 juta.

## C12. Emergency Fund Planner

**Fungsional.** Mengukur berapa lama rumah tangga dapat bertahan jika pemasukan berhenti. Target 6, 9, atau 12 bulan pengeluaran wajib, dengan minimum 6 bulan.

**Sumber data dan rumus (`emergency_fund_status`).**

| Besaran | Rumus |
|---|---|
| Pengeluaran wajib bulanan | Rata-rata realisasi kategori `is_essential` pada **3 periode tertutup terakhir yang memiliki transaksi**. Jika belum ada, dipakai **rencana alokasi** kategori wajib di periode berjalan. Jika itu pun belum ada, hasilnya "data belum cukup". |
| Target | `pengeluaran wajib × 6 / 9 / 12` (`households.emergency_target_months`) |
| Dana tersedia | Saldo terkumpul tujuan bertipe `emergency_fund` (aset likuid yang memang dialokasikan untuk darurat) |
| Coverage | `dana tersedia ÷ pengeluaran wajib` (bulan) |
| Kekurangan | `max(target − dana tersedia, 0)` |
| Estimasi waktu | `ceil(kekurangan ÷ rata-rata kontribusi 90 hari terakhir per bulan)` |

Rumah, kendaraan, dan investasi yang sulit dicairkan **tidak** dihitung otomatis. Contoh dari chat: pengeluaran wajib Rp6.950.000 → target 6 bulan Rp41.700.000. Dana Rp20.000.000 memberi coverage 2,88 bulan (48%). Rumus di atas menghasilkan angka yang sama.

## C13. Financial Health Score

**Fungsional.** Skor 0–100 dari lima indikator dengan formula transparan. Indikator yang datanya belum cukup ditandai "belum tersedia", **bukan** diberi nilai nol.

**Tabel.**

```sql
create table public.financial_health_snapshots (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id) on delete cascade,
  budget_period_id     uuid not null,
  score                numeric(5,2),        -- null = data belum cukup
  label                text,
  indicators           jsonb not null,
  indicators_available smallint not null,
  formula_version      text not null,
  computed_at          timestamptz not null default now(),
  unique (budget_period_id, formula_version),
  foreign key (household_id, budget_period_id) references public.budget_periods (household_id, id) on delete cascade
);
```

**Formula v1 (`formula_version = 'v1'`).**

| Indikator | Bobot | Nilai | Skor 100 | Skor 0 | Tidak tersedia bila |
|---|---:|---|---|---|---|
| Saving ratio | 20% | kontribusi tabungan periode ÷ pemasukan | ≥ 20% | 0% | pemasukan periode = 0 |
| Expense ratio | 20% | pengeluaran kategori wajib ÷ pemasukan | ≤ 50% | ≥ 90% | pemasukan periode = 0 |
| Emergency fund coverage | 25% | coverage dalam bulan (C12) | ≥ 6 bulan | 0 bulan | belum ada tujuan dana darurat atau data pengeluaran wajib |
| Debt burden ratio | 20% | cicilan utang yang jatuh tempo di periode ÷ pemasukan | ≤ 10% | ≥ 40% | pemasukan periode = 0 |
| Bill payment consistency | 15% | tagihan dibayar ≤ jatuh tempo ÷ tagihan yang jatuh tempo | 100% | 0% | belum ada tagihan jatuh tempo |

Skor di antara batas bersifat linear. **Skor total** = `Σ(bobot × skor) ÷ Σ(bobot indikator yang tersedia)`, dan hanya ditampilkan jika indikator yang tersedia mewakili **≥ 60% bobot**. Label: ≥ 80 **Sehat**, 60–79 **Cukup**, 40–59 **Perlu perhatian**, < 40 **Rentan**.

Ambang di atas adalah **usulan awal** dan perlu disetujui (lihat Bagian F). Jika ambang diubah, buat `formula_version` baru agar snapshot lama tetap konsisten.

Hasil uji: periode November tanpa transaksi menghasilkan "Data belum cukup" (skor `null`, bukan 0) ✅. Periode Desember menghasilkan skor 79 "Cukup" dengan 4 dari 5 indikator ✅.

## C14. Bill Reminder, Subscription Tracker, dan notifikasi

**Fungsional.** Pengingat untuk kontrakan, listrik, air, Wi-Fi, cicilan, asuransi, BPJS, dan langganan. Tombol **tandai sudah dibayar** membuat transaksi terkait. Subscription Tracker (Netflix, Spotify, iCloud, YouTube Premium, software) memakai tabel yang sama dengan `kind = 'subscription'`.

**Tabel dan view.**

```sql
create type public.bill_kind         as enum ('bill', 'subscription');

create type public.recurrence        as enum ('weekly', 'monthly', 'quarterly', 'yearly');

create table public.recurring_bills (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  name               text not null,
  kind               public.bill_kind not null default 'bill',   -- subscription = Subscription Tracker
  provider           text,                                         -- PLN, Netflix, BPJS, ...
  category_id        uuid,
  default_account_id uuid,
  amount             numeric(18,2) not null check (amount >= 0),
  amount_is_estimate boolean not null default false,               -- listrik/air yang nominalnya berubah
  frequency          public.recurrence not null default 'monthly',
  interval_count     smallint not null default 1 check (interval_count between 1 and 12),
  anchor_date        date not null,                                -- jatuh tempo pertama
  ends_on            date,
  remind_days_before smallint[] not null default '{3,1,0}',
  is_active          boolean not null default true,
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, category_id) references public.categories (household_id, id) on delete set null (category_id),
  foreign key (household_id, default_account_id) references public.accounts (household_id, id) on delete set null (default_account_id)
);

create table public.bill_occurrences (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  bill_id        uuid not null,
  due_date       date not null,
  amount_due     numeric(18,2) not null check (amount_due >= 0),
  status         text not null default 'unpaid' check (status in ('unpaid', 'paid', 'skipped')),
  paid_on        date,
  transaction_id uuid,
  created_at     timestamptz not null default now(),
  unique (bill_id, due_date),
  foreign key (household_id, bill_id) references public.recurring_bills (household_id, id) on delete cascade,
  foreign key (household_id, transaction_id) references public.transactions (household_id, id) on delete set null (transaction_id)
);

create index bill_occurrences_due_idx on public.bill_occurrences (household_id, due_date) where status = 'unpaid';

create table public.recurring_incomes (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  name               text not null,                      -- Gaji Suami, Gaji Istri, ...
  account_id         uuid,
  amount             numeric(18,2) not null check (amount >= 0),
  amount_is_estimate boolean not null default true,
  frequency          public.recurrence not null default 'monthly',
  interval_count     smallint not null default 1 check (interval_count between 1 and 12),
  anchor_date        date not null,                      -- tanggal gajian pertama
  ends_on            date,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  foreign key (household_id, account_id) references public.accounts (household_id, id) on delete set null (account_id)
);

create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  kind         text not null,           -- bill_due, loan_due, document_expiry, budget_threshold
  title        text not null,
  body         text,
  ref_table    text,
  ref_id       uuid,
  dedupe_key   text not null,
  channel      text not null default 'in_app' check (channel in ('in_app', 'email')),
  send_after   timestamptz not null default now(),
  sent_at      timestamptz,
  read_at      timestamptz,
  created_at   timestamptz not null default now(),
  unique (user_id, dedupe_key, channel)
);

create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;

create view public.v_upcoming_obligations with (security_invoker = true) as
select 'bill'::text as source, o.id as ref_id, o.household_id, b.name, b.kind::text as subtype,
       o.due_date, o.amount_due as amount, o.due_date < public.household_today(o.household_id) as is_overdue
from public.bill_occurrences o
join public.recurring_bills b on b.id = o.bill_id
where o.status = 'unpaid'
union all
select 'loan', s.installment_id, s.household_id, l.name, l.kind::text,
       s.due_date, s.total_due - s.total_paid, s.status = 'overdue'
from public.v_loan_installment_status s
join public.loans l on l.id = s.loan_id
where s.status <> 'paid' and l.status = 'active' and l.direction = 'borrowed';

create view public.v_subscription_costs with (security_invoker = true) as
select b.id as bill_id, b.household_id, b.name, b.provider, b.amount, b.frequency, b.interval_count,
       b.default_account_id,
       round(b.amount * case b.frequency when 'weekly' then 52.0 / 12 when 'monthly' then 1
                                         when 'quarterly' then 1.0 / 3 else 1.0 / 12 end
             / b.interval_count, 0) as monthly_equivalent,
       round(b.amount * case b.frequency when 'weekly' then 52.0 when 'monthly' then 12
                                         when 'quarterly' then 4 else 1 end
             / b.interval_count, 0) as yearly_equivalent,
       (select min(o.due_date) from public.bill_occurrences o
         where o.bill_id = b.id and o.status = 'unpaid') as next_renewal
from public.recurring_bills b
where b.kind = 'subscription' and b.is_active;
```

**Logika.**
- `generate_bill_occurrences(60)` (job harian) membuat jatuh tempo 60 hari ke depan. Tanggal dihitung dari `anchor_date`, sehingga tagihan tanggal 31 tidak bergeser permanen setelah bulan Februari. Fungsi ini idempoten ✅.
- `mark_bill_paid(occurrence, rekening?, nominal?, tanggal?)` membuat transaksi `expense` (source `bill`) dan menautkannya ✅. Pembayaran ganda ditolak ✅. Jika transaksinya di-void, tagihan kembali berstatus belum dibayar.
- `skip_bill_occurrence` dipakai untuk tagihan yang tidak berlaku bulan itu.
- `amount_is_estimate` dipakai untuk tagihan yang nominalnya berubah (listrik, air). Nominal aktual diisi saat membayar.
- Cicilan pinjaman ikut tampil di `v_upcoming_obligations`.
- Subscription: biaya bulanan dan tahunan setara serta tanggal perpanjangan berikutnya ✅ (iCloud Rp450.000 per tahun = Rp37.500 per bulan).

**Notifikasi.**
- `queue_due_reminders` (job harian pukul 07.00 WIB) membuat notifikasi in-app per anggota untuk tagihan (H-3/H-1/hari H, bisa diatur per tagihan), cicilan (H-3/H-1/hari H), dan masa berlaku dokumen (H-60/30/7). `dedupe_key` mencegah notifikasi ganda ✅.
- Email: Edge Function `send-notifications` dipanggil `pg_net` setiap 15 menit. Fungsi ini mengirim baris `channel = 'email'` yang `sent_at`-nya masih kosong lewat penyedia email, lalu mengisi `sent_at`. Baris email dibuat hanya untuk anggota yang mengaktifkan pengingat email (tambah kolom preferensi di `profiles` saat V4).
- Push notification (Phase 2) memakai tabel `push_tokens` dan Edge Function yang sama.

## C15. Cash Flow Forecast

**Fungsional.** Perkiraan saldo sampai akhir periode, lengkap dengan asumsi dan tingkat ketidakpastian. Tidak menjanjikan angka pasti.

**`forecast_cash_flow(household, sampai?)` mengembalikan:**

| Komponen | Sumber |
|---|---|
| Saldo likuid awal | Rekening aktif bank, e-wallet, dan tunai (`v_account_balances`) |
| + Pemasukan rutin | `recurring_incomes` (tanggal gajian) yang terjadwal setelah hari ini |
| − Tagihan | `bill_occurrences` yang belum dibayar sampai tanggal akhir (termasuk yang terlambat) |
| − Cicilan | Cicilan utang aktif yang belum lunas sampai tanggal akhir |
| − Pengeluaran variabel | Rata-rata 3 jendela 30 hari terakhir (di luar tagihan) × sisa hari |
| **Rentang** | low = jendela termahal, high = jendela termurah |
| **Confidence** | `low` jika riwayat < 60 hari, `medium` < 90 hari, selebihnya `high` |
| Asumsi | Daftar teks yang ditampilkan di UI |

Contoh dari chat (Rp12.500.000 − tagihan Rp3.000.000 − pengeluaran lain Rp2.000.000 = Rp7.500.000) ditampilkan sebagai **estimasi** dengan rentang dan asumsinya.

## C16. Dashboard & laporan

| Widget | Sumber |
|---|---|
| Total saldo semua rekening dan chip per rekening | `v_account_balances` |
| Pemasukan, pengeluaran, tabungan periode berjalan | `v_period_summary` |
| Total alokasi dan dana belum dialokasikan (merah jika negatif) | `v_period_summary.total_planned`, `.unallocated` |
| Progress bar per kategori (ok, warning ≥ 80%, over) | `v_budget_vs_actual` |
| Donut komposisi alokasi | `budget_allocations` |
| Grafik pemasukan vs pengeluaran per bulan | `v_period_summary` beberapa periode |
| Transaksi terbaru | `transactions` (limit 10) |
| Tagihan dan cicilan terdekat | `v_upcoming_obligations` |
| Net worth (V3), Health Score (V4) | `net_worth_snapshots`, `financial_health_snapshots` |

**Laporan bulanan**: pemasukan per sumber, rencana vs realisasi per kategori, kategori terboros dan yang melebihi anggaran, tabungan dan progres tujuan, perbandingan dengan bulan sebelumnya, serta tombol **Tutup periode**. Ekspor CSV, Excel, dan PDF dibuat di server dari view yang sama (V2).

Label wajib dibedakan: **Total saldo rekening** (uang yang ada) ≠ **Total alokasi** (rencana) ≠ **Sisa anggaran** (rencana − realisasi).

## C17. Audit log

```sql
create table public.audit_logs (
  id            bigint generated always as identity primary key,
  household_id  uuid,
  actor_user_id uuid,
  action        text not null,     -- INSERT / UPDATE / DELETE / document.download / ...
  table_name    text,
  record_id     text,
  old_data      jsonb,
  new_data      jsonb,
  created_at    timestamptz not null default now()
);

create index audit_logs_household_idx on public.audit_logs (household_id, created_at desc);
```

- Trigger `tg_audit_row` mencatat INSERT, UPDATE, dan DELETE pada tabel keuangan, aturan anggaran, pinjaman, dokumen, dan keanggotaan, lengkap dengan data lama dan baru. Kolom `enc_wrapped_dek`, `enc_iv`, dan `token_hash` disembunyikan.
- Aksi khusus seperti `document.download` dicatat oleh RPC.
- Anggota household bisa **membaca** log household-nya. Tidak ada yang bisa mengubah atau menghapusnya lewat API.

---

# Bagian D: Operasional

## D1. Background job

| Job | Jadwal (UTC) | WIB | Fungsi | Pelaksana |
|---|---|---|---|---|
| Buat periode anggaran | `5 17 * * *` | 00.05 | `ensure_budget_periods()` | pg_cron |
| Buat jatuh tempo tagihan | `10 17 * * *` | 00.10 | `generate_bill_occurrences(60)` | pg_cron |
| Antrekan pengingat | `0 0 * * *` | 07.00 | `queue_due_reminders()` | pg_cron |
| Kirim email notifikasi | `*/15 * * * *` | — | Edge Function `send-notifications` | pg_cron + pg_net |
| Snapshot net worth | `30 17 * * *` (aktif hanya tanggal 1 WIB) | 00.30 | `snapshot_net_worth_all()` | pg_cron |
| Tandai upload gantung | `15 * * * *` | — | `expire_pending_uploads()` | pg_cron |
| Bersihkan objek R2 | harian | — | Cron Trigger Worker `vault-api` | Cloudflare |
| Rotasi KEK (saat dibutuhkan) | manual | — | Script rewrap DEK | Worker |

Fungsi job tidak diberi izin EXECUTE untuk pengguna ✅. URL proyek dan secret untuk pemanggilan `pg_net` disimpan di **Supabase Vault**, bukan di kode migrasi.

## D2. Keamanan & privasi

- **RLS di semua tabel**, dengan `revoke` untuk role `anon` dan EXECUTE fungsi dibatasi ke role `authenticated`. Fungsi internal berawalan `_` dan fungsi job tidak bisa dipanggil pengguna.
- **Fungsi SECURITY DEFINER** memakai `set search_path = ''` dan nama yang sepenuhnya terkualifikasi untuk mencegah serangan search_path.
- **Headers** dari `proxy.ts`: CSP dengan nonce (`connect-src` hanya untuk Supabase, `files.<domain>`, dan Turnstile), HSTS, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, dan `X-Frame-Options: DENY`.
- **Rate limiting**: bawaan Supabase Auth untuk endpoint auth, Vercel Firewall untuk Server Actions sensitif (import, hapus household), dan rate limiting rule Cloudflare untuk `files.<domain>`.
- **Tidak pernah** menyimpan PIN, password, OTP, atau kredensial internet banking. Import hanya memakai file export.
- **Secret**: secret key Supabase hanya dipakai di Edge Function dan cron Worker, tidak pernah di browser maupun Vercel. KEK hanya ada di Cloudflare.
- **Data pribadi**: KTP dan KK termasuk data pribadi yang diatur **UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi**. Karena data disimpan di Singapore dan dikelola penyedia luar negeri, sebaiknya dilakukan kajian kepatuhan sebelum peluncuran publik (dasar pemrosesan, transfer data lintas negara, hak hapus dan ekspor). Catatan ini bukan nasihat hukum.
- **Hak pengguna**: ekspor data household (CSV dan ZIP dokumen terdekripsi) dan penghapusan household oleh pemilik akun, dengan konfirmasi mengetik nama household (cascade ✅ + purge objek R2).
- **File**: allowlist MIME, magic bytes, batas ukuran, dan file tidak pernah dirender sebagai HTML.

## D3. Testing & CI/CD

| Lapisan | Alat | Cakupan minimum |
|---|---|---|
| Database | pgTAP (`supabase test db`) | Semua skenario di Lampiran B: RLS lintas household, RPC, trigger, view |
| Domain/util | Vitest | Parser CSV/XLSX dan preset bank, format Rupiah, skema Zod |
| Worker | Vitest + Miniflare | JWT invalid atau kedaluwarsa ditolak, magic bytes, enkripsi lalu dekripsi bolak-balik |
| E2E | Playwright (viewport mobile + desktop) | Onboarding, tambah transaksi, alokasi, import, vault |

**Pipeline (GitHub Actions):**
1. Pada setiap PR: lint, typecheck, Vitest, `supabase db start` + migrasi + pgTAP, lalu Vercel membuat Preview yang terhubung ke Supabase staging.
2. Setelah merge ke `main`: `supabase db push` ke staging, `wrangler deploy --env staging`, lalu E2E di staging.
3. Untuk rilis (tag): `supabase db push` ke production (dengan approval), `wrangler deploy`, lalu Vercel Production.
4. Migrasi selalu **maju saja** (tanpa rollback destruktif). Perubahan skema yang merusak kompatibilitas dibagi menjadi dua rilis.

## D4. Environment variables & secrets

| Lokasi | Nama | Isi |
|---|---|---|
| Vercel | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publik (dilindungi RLS) |
| Vercel | `NEXT_PUBLIC_FILES_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Publik |
| Supabase Auth | Turnstile secret, custom SMTP | Diatur lewat dashboard |
| Supabase Vault | `project_url`, `notifications_cron_secret` | Dipakai pg_net |
| Supabase Edge Function | `EMAIL_API_KEY`, `NOTIFICATIONS_CRON_SECRET` | |
| Cloudflare Worker | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VAULT_KEK_V1` (+ `KEK_ACTIVE_ID`), `SUPABASE_SECRET_KEY` (khusus cron purge), binding R2 `VAULT_BUCKET` | KEK sebaiknya disimpan di Secrets Store |

## D5. Observability & backup

- Log: Vercel (functions dan firewall), Supabase (Postgres, Auth, Edge Functions, serta Advisors untuk keamanan dan performa), Cloudflare Workers Logs. Sentry boleh ditambahkan untuk error frontend.
- Alarm minimal: job cron gagal (`cron.job_run_details`), lonjakan 4xx/5xx di Worker, error rate Server Actions.
- **Backup**: aktifkan backup harian Supabase (paket berbayar) dan pertimbangkan PITR. R2 tidak memiliki versioning bawaan seperti backup database, jadi pertimbangkan replikasi berkala ciphertext ke bucket kedua. KEK **harus** dicadangkan secara terpisah dan aman; tanpa KEK, seluruh dokumen tidak bisa dipulihkan.

---

# Bagian E: Roadmap Teknis per Fase

| Tahap | Migrasi (bagian `homebudget-schema.sql`) | Komponen aplikasi | Job / infra |
|---|---|---|---|
| **MVP** | extensions, enums, tenancy, helpers, accounts, categories, budget, transactions, audit, views inti, posting internals, RPC households/transactions/budget, triggers, RLS, grants | Auth (email/password + Turnstile), onboarding household, Home, History, Add, Accounts, Budgets, Categories, Settings, PWA manifest | `ensure_budget_periods` |
| **V2** | goals, loans, import, RPC goals/loans/import | Goals, Loans, Import (CSV lalu XLSX), ekspor laporan | — |
| **V3** | vault, assets (dasar), RPC vault, analytics: net worth dan emergency fund | Worker `vault-api` + R2 + KEK, Vault, Net Worth, Emergency Fund | `snapshot_net_worth_all`, `expire_pending_uploads`, cron purge R2 |
| **V4** | bills, notifications, recurring_incomes, analytics: health dan forecast | Bills, notifikasi in-app dan email, Health Score, Forecast | `generate_bill_occurrences`, `queue_due_reminders`, Edge Function email |
| **V5** | asset_maintenance_logs, transaction_attachments | Asset Management lengkap, Subscription Tracker, foto struk, analisis tren | — |
| **Phase 2 (mobile)** | `push_tokens` | Aplikasi Android dan iOS memakai Supabase RPC dan Worker yang sama, push notification, biometrik (membuka sesi tersimpan) | Edge Function push |

Tabel `homebudget-schema.sql` sudah lengkap untuk semua fase. Saat implementasi, pecah file ini menjadi beberapa migrasi sesuai kolom kedua agar setiap rilis hanya membawa tabel yang dipakai.

---

# Bagian F: Keputusan Terbuka & Risiko

| # | Topik | Usulan di dokumen ini | Perlu keputusan |
|---|---|---|---|
| 1 | Domain produk | Placeholder `<domain>` | Arti teks `devcreations.com` dan `budgetbuddie.com` di chat |
| 2 | KMS/HSM untuk vault | KEK di secret Cloudflare. Pemisahan tiga penyedia mengurangi risiko, tetapi ini **bukan** HSM. | Terima untuk Phase 1, atau tambahkan KMS eksternal (mis. AWS KMS / GCP KMS) sebagai penyedia keempat |
| 3 | Malware scanning | Validasi ketat tanpa pemindaian antivirus | Upgrade ke paket Cloudflare Enterprise + add-on, layanan pemindaian pihak ketiga, atau terima risikonya |
| 4 | Penyedia email | Resend atau sejenisnya (di luar tiga platform) | Pilih penyedia dan domain pengirim |
| 5 | Ambang Health Score | Tabel v1 di C13 | Setujui ambang dan label |
| 6 | Sumber dana darurat | Tujuan bertipe `emergency_fund` | Alternatif: tandai rekening tertentu sebagai dana darurat |
| 7 | Prioritas alokasi manual | Didanai lebih dulu daripada aturan | Konfirmasi |
| 8 | Mode default pemasukan tambahan | `incremental` | Atau selalu `recalculate` |
| 9 | Commit import | Atomik per baris + ringkasan | Atau semua-atau-tidak sama sekali |
| 10 | Multi-currency (Wise) | Phase 1 hanya IDR | Kapan mendukung valas dan kurs |
| 11 | Lokasi data & UU PDP | Singapore | Kajian kepatuhan sebelum peluncuran |
| 12 | Saldo negatif rekening tunai/bank | Diizinkan, UI memberi peringatan | Blokir atau peringatan saja |
| 13 | Vault tanpa MFA | Diputuskan: tidak ada MFA/OTP. Mitigasi: sesi login berumur pendek, audit log setiap download, enkripsi per dokumen, dan notifikasi "login dari perangkat baru" (opsional). | Siapa pun yang memegang sesi login (mis. HP tidak terkunci) bisa membuka KTP/KK. Terima risikonya? |
| 14 | Satu akun per household | Diputuskan: tanpa peran dan tanpa undangan. Suami dan istri memakai satu login bersama. | Akibatnya kolom "dibayar oleh" dan audit log tidak bisa membedakan siapa yang mencatat, dan password harus dibagi. Terima, atau nanti tambahkan kembali multi-akun (skema sudah siap lewat `household_members`)? |

**Keputusan yang sudah tetap** (dari chat dan desain): satu akun login per household (tanpa undangan, tanpa peran, tanpa MFA/OTP); periode bulanan dengan tanggal mulai yang bisa diatur; kombinasi persentase, nominal tetap, dan sisa dana; alokasi virtual; tabungan dilacak sebagai kontribusi tujuan; tanpa matriks hak akses dokumen; Phase 1 hanya web.

---

# Lampiran

## Lampiran A: ERD (inti)

```mermaid
erDiagram
  households ||--o{ household_members : "anggota"
  households ||--o{ accounts : "memiliki"
  households ||--o{ categories : "mendefinisikan"
  categories ||--o{ categories : "subkategori"
  households ||--o{ budget_periods : "merencanakan"
  budget_periods ||--o{ budget_allocations : "berisi"
  categories ||--o{ budget_allocations : "dialokasikan"
  categories ||--o{ allocation_rules : "diatur"
  households ||--o{ transactions : "mencatat"
  transactions ||--|{ ledger_entries : "mutasi"
  accounts ||--o{ ledger_entries : "saldo"
  categories |o--o{ transactions : "kategori"
  savings_goals ||--o{ goal_contributions : "kontribusi"
  transactions |o--o{ goal_contributions : "memindahkan dana"
  loans ||--o{ loan_installments : "jadwal"
  loans ||--o{ loan_payments : "pembayaran"
  transactions ||--o| loan_payments : "kas"
  recurring_bills ||--o{ bill_occurrences : "jatuh tempo"
  transactions |o--o{ bill_occurrences : "dibayar oleh"
  statement_imports ||--o{ statement_import_rows : "baris"
  transactions |o--o{ statement_import_rows : "hasil import"
  documents ||--o{ document_versions : "versi"
  assets ||--o{ asset_valuations : "valuasi"
  loans |o--o{ assets : "membiayai"
```

## Lampiran B: Hasil uji skema

Skema di `homebudget-schema.sql` dimuat ke **PostgreSQL 16** dengan *stub* objek Supabase (`auth.users`, `auth.uid()`, `auth.jwt()`, role `authenticated`/`anon`). Skenario uji dijalankan sebagai pengguna terautentikasi dan menghasilkan **78 pemeriksaan lolos, 0 gagal**:

- **Household**: profil otomatis, kategori bawaan, pembuat adalah satu-satunya anggota, akun lain tidak bisa melihat household, fungsi undangan dan kolom peran tidak ada.
- **Rekening & transaksi**: saldo per rekening, transfer tidak mengubah total, refund, void, transaksi sebelum saldo awal ditolak, kategori tidak cocok ditolak, insert langsung ditolak oleh RLS.
- **Anggaran**: alokasi Rp12.500.000 sama dengan tabel chat, mode incremental untuk bonus, batas 100%, aturan pada subkategori ditolak, kekurangan dana terlihat (`unallocated` = −Rp440.000) dan kategori prioritas terendah `is_funded = false`, periode tumpang tindih ditolak, periode tertutup terkunci dan tidak bisa dibuka kembali.
- **Tabungan**: kontribusi dengan perpindahan rekening, kontribusi virtual, tidak terhitung ganda.
- **Pinjaman**: jadwal anuitas 24 bulan dengan total pokok tepat Rp45.000.000, pembayaran memisahkan pokok dan bunga, kelebihan bayar ditolak, piutang lunas lalu aktif lagi setelah void, pencairan bukan pemasukan dan tidak bisa dicatat dua kali.
- **Tagihan**: jatuh tempo idempoten, pengingat H-1, bayar sekali, biaya langganan bulanan setara.
- **Import**: kategori otomatis (PLN → Listrik), dugaan duplikat, baris identik dalam satu file, file tumpang tindih terdeteksi, impor ulang paksa gagal per baris, transfer antar rekening sendiri.
- **Vault**: bisa dibuka tanpa MFA, allowlist MIME, versi tidak bisa diselesaikan dua kali, download diaudit, kunci terbungkus tidak masuk audit, pengingat kedaluwarsa tanpa judul dokumen.
- **Analitik**: identitas net worth, aset memakai nilai estimasi, emergency fund (fallback ke rencana), forecast, health score `null` saat data kurang dan 79 "Cukup" saat data cukup.
- **Isolasi**: pengguna luar tidak bisa membaca rekening, transaksi, maupun view household lain; tidak bisa posting, menulis, atau mereferensikan kategori household lain (composite FK); tidak bisa mengakses vault; tidak bisa menjalankan fungsi job. Penghapusan household berjalan *cascade*.

Yang **belum** diuji di sini: pg_cron dan pg_net (blok `cron` otomatis dilewati jika ekstensinya belum aktif), Worker, Edge Function, dan UI. Semua itu masuk cakupan D3.

## Lampiran C: Sumber

- Vercel: [Should I use Cloudflare in front of Vercel?](https://vercel.com/kb/guide/cloudflare-with-vercel) dan [Reverse Proxy Servers and Vercel](https://vercel.com/docs/security/reverse-proxy)
- Vercel: [Vercel Functions Limits](https://vercel.com/docs/functions/limitations) dan [Vercel Functions now support request bodies up to 20MiB](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib)
- Next.js: [proxy.js file convention](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) dan [Migration to Proxy](https://nextjs.org/docs/messages/middleware-to-proxy)
- Supabase: [JWT Signing Keys](https://supabase.com/docs/guides/auth/signing-keys), [JSON Web Token (JWT)](https://supabase.com/docs/guides/auth/jwts), [Enable CAPTCHA Protection](https://supabase.com/docs/guides/auth/auth-captcha)
- Vercel Community: [Supabase Cloudflare Turnstile dan preview deployment](https://community.vercel.com/t/supabase-cloudflare-turnstile-hostname-matching-doesn-t-cover-vercel-preview-deployment-subdomains/33043)
- Cloudflare: [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/), [Malicious uploads detection](https://developers.cloudflare.com/waf/detections/malicious-uploads/), [WAF availability](https://developers.cloudflare.com/waf/), [Secrets Store with Workers](https://developers.cloudflare.com/secrets-store/integrations/workers/)
- SheetJS: [Instalasi Node.js / CDN](https://docs.sheetjs.com/docs/getting-started/installation/nodejs) dan [Issue CVE-2023-30533](https://git.sheetjs.com/sheetjs/sheetjs/issues/2961)
- Dokumen sumber produk: chat perencanaan Kas Serumah (attachment) dan `homebudget-household-financial-planner.md` versi sebelumnya
