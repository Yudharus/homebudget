# Kas Serumah: keamanan aplikasi web

Kas Serumah menyimpan data keuangan rumah tangga (saldo, transaksi, utang) dan nantinya dokumen identitas (KTP, KK)
di Document Vault. Dokumen ini menjelaskan model ancaman, kontrol yang sudah diterapkan, temuan pemeriksaan terakhir,
risiko yang diterima, dan checklist sebelum produksi. Diperbarui: 18 Desember 2026.

## 1. Model ancaman

| Aset | Ancaman utama | Kontrol utama |
|---|---|---|
| Data keuangan household | Pengguna lain membaca/mengubah data household lain (kebocoran antar tenant) | RLS + `is_household_member` di semua tabel, composite foreign key |
| Integritas saldo & ledger | Manipulasi saldo langsung lewat API, penghapusan jejak | Tabel uang hanya-baca bagi klien; mutasi lewat RPC; void bukan hapus; periode tertutup immutable; audit log |
| Akun pengguna | Pencurian password, credential stuffing, pengambilalihan sesi | Supabase Auth (hash bcrypt), CAPTCHA opsional, rate limit Auth, CSP terhadap XSS |
| Sesi di browser | XSS mencuri token, CSRF, clickjacking | CSP nonce + `strict-dynamic`, Origin check Server Actions, `frame-ancestors 'none'` |
| Kunci & rahasia | Service key bocor ke browser atau repo | Hanya publishable key di klien; `.env*` di-gitignore; password seed lewat env |
| Dokumen vault (V3) | Kebocoran file sensitif | Rencana: enkripsi per dokumen (AES-256-GCM), ciphertext di R2, DEK di Supabase, KEK di Worker |

## 2. Lapisan keamanan

```text
Browser ──HTTPS──▶ Vercel (Next.js)
  │                 ├─ proxy.ts: refresh sesi, CSP nonce, security headers, redirect ke /login
  │                 ├─ Server Actions: validasi Zod → supabase.rpc() dengan JWT pengguna
  │                 └─ Server Components: baca view/tabel dengan JWT pengguna (RLS berlaku)
  └──────────────▶ Supabase (Postgres + Auth)
                    ├─ RLS di semua tabel public (household_members sebagai dasar)
                    ├─ RPC SECURITY DEFINER, search_path = '', cek keanggotaan eksplisit
                    ├─ Trigger: guard periode tertutup, guard kategori/aturan, audit log
                    └─ Grant: anon dicabut; authenticated hanya lewat RLS & RPC
```

Tidak ada server API terpisah dan tidak ada service role key di aplikasi web, sehingga **setiap request ke database
membawa JWT pengguna dan selalu melewati RLS**.

## 3. Kontrol yang sudah diterapkan

### 3.1 Autentikasi & sesi
- Supabase Auth: password disimpan sebagai hash bcrypt; konfirmasi email aktif di project.
- Sesi lewat cookie `@supabase/ssr`, `SameSite=Lax`; di-refresh di `proxy.ts` pada setiap request.
- Server memverifikasi sesi dengan `supabase.auth.getClaims()` (`lib/supabase/server.ts`). Verifikasi lokal via JWKS
  bila project memakai JWT signing key asimetris; kalau belum, Supabase memverifikasinya ke server Auth.
- Halaman aplikasi diproteksi di `lib/supabase/proxy.ts`: tanpa sesi → `/login?next=…`.
- Parameter `next` divalidasi (harus diawali `/` dan bukan `//`) untuk mencegah **open redirect**
  (`lib/actions/auth.ts`, `app/auth/confirm/route.ts`).
- Reset password selalu menjawab sukses agar **tidak membocorkan email mana yang terdaftar**.
- CAPTCHA Cloudflare Turnstile didukung di daftar, masuk, dan reset (aktif bila `NEXT_PUBLIC_TURNSTILE_SITE_KEY` diisi).

### 3.2 Otorisasi & isolasi data (multi-tenancy)
- RLS aktif di **semua** tabel `public`. Policy memakai `is_household_member(household_id)` (`SECURITY DEFINER`,
  `search_path = ''`).
- Composite foreign key `(household_id, x_id)` mencegah referensi lintas household di level database.
- Tabel uang (`transactions`, `ledger_entries`, `goal_contributions`, `loan_payments`, …) **hanya bisa dibaca** klien;
  penulisan wajib lewat RPC yang memanggil `_assert_member`.
- Fungsi internal berawalan `_` tidak diberi EXECUTE untuk `authenticated`.
- Role `anon` tidak punya akses tabel dan (sejak migrasi `20261218000000`) tidak bisa memanggil RPC aplikasi.
- Diuji otomatis di `supabase/tests/run-pglite.mjs`: akun lain tidak melihat household, tidak bisa menulis transaksi
  langsung, tidak bisa membuat periode, dan `anon` tidak punya hak eksekusi.

### 3.3 Integritas data keuangan
- Uang `numeric(18,2)`; penjumlahan di Postgres (view & RPC), bukan di JavaScript.
- Saldo dihitung dari ledger (`opening_balance + Σ ledger`), tidak disimpan, sehingga tidak bisa "disetel".
- Transaksi tidak pernah dihapus: `void_transaction` wajib alasan; jejak tetap ada.
- Periode yang ditutup immutable (trigger menolak insert/update/void di tanggalnya).
- Trigger `tg_audit_row` mencatat perubahan tabel penting ke `audit_logs` (hanya-baca bagi klien).

### 3.4 Validasi input
- Semua Server Action memvalidasi input dengan skema Zod bersama (`packages/shared/src/schemas.ts`): UUID, tanggal,
  nominal > 0, panjang teks, enum.
- Database menegakkan ulang aturan lewat constraint, trigger, dan pemeriksaan di RPC (validasi berlapis).
- Pesan error database diterjemahkan (`lib/actions/result.ts`) tanpa membocorkan detail internal.

### 3.5 Keamanan browser (XSS, CSRF, clickjacking)
- **CSP per request dengan nonce** di `proxy.ts`: `script-src 'self' 'nonce-…' 'strict-dynamic'`, `object-src 'none'`,
  `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `connect-src` hanya ke origin sendiri dan Supabase,
  `upgrade-insecure-requests` di produksi.
- React meng-escape semua output; tidak ada `dangerouslySetInnerHTML` di kode aplikasi.
- **CSRF**: Server Actions hanya menerima POST dan Next.js membandingkan header `Origin` dengan host; cookie `SameSite=Lax`.
- Header tambahan: `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`,
  `X-Powered-By` dimatikan. HSTS disediakan otomatis oleh Vercel untuk domain produksi.

### 3.6 Rahasia & konfigurasi
- Browser hanya menerima **publishable key** (aman dipublikasikan; dibatasi RLS). Service role / secret key tidak dipakai
  di aplikasi web.
- `.env`, `.env.local`, `.claude/settings.local.json` ada di `.gitignore`.
- Password akun demo tidak pernah ditulis ke repo: `run-demo-admin.mjs` membacanya dari `HB_ADMIN_PASSWORD` dan file
  SQL sementara langsung dihapus.
- Cookie tema (`hb-theme`) tidak berisi data sensitif.

### 3.7 Privasi
- PWA tidak meng-cache data keuangan untuk offline.
- Menghapus household menghapus seluruh datanya (cascade), sebagai dasar hak penghapusan data pengguna.

## 4. Hasil pemeriksaan terakhir (Supabase security advisor, 18 Des 2026)

| Temuan | Tingkat | Status |
|---|---|---|
| `ensure_current_period` bisa dieksekusi role `anon` | WARN | **Diperbaiki** oleh migrasi `20261218000000_security_hardening.sql` (perlu di-push ke Supabase). Sebelumnya tidak ada data yang bocor karena fungsi menolak tanpa login. |
| 24 RPC `SECURITY DEFINER` bisa dieksekusi `authenticated` | WARN | **Diterima (by design)**: pola RPC spesifikasi B7; setiap fungsi memeriksa keanggotaan household dan memakai `search_path = ''`. |
| Ekstensi `btree_gist` di schema `public` | WARN | Terbuka: pindahkan ke schema `extensions` pada migrasi berikutnya. Risiko rendah. |
| Leaked password protection (HaveIBeenPwned) nonaktif | WARN | Terbuka: aktifkan di Dashboard → Authentication. |

Jalankan ulang kapan saja:

```powershell
pnpm exec supabase db advisors --remote --type security --level info
```

## 5. Risiko yang diterima & keputusan terbuka

| Risiko | Keterangan | Mitigasi / rekomendasi |
|---|---|---|
| Tanpa MFA/OTP (spesifikasi F13) | Siapa pun yang memegang sesi (HP tidak terkunci) bisa membuka data | Sesi pendek + timeout tidak aktif; audit log; pertimbangkan MFA opsional sebelum Document Vault dirilis |
| Satu login per household (F14) | Password dibagi pasangan; audit log tidak membedakan pelaku | Skema sudah siap multi-akun lewat `household_members` |
| Cookie sesi bisa dibaca JavaScript | `@supabase/ssr` memerlukan akses dari browser client | CSP ketat mencegah skrip asing; jangan menambahkan skrip pihak ketiga tanpa review |
| **Akun demo `admin`** | Password-nya pernah dibagikan lewat chat dan berpola mudah ditebak | **Jangan dipakai di produksi**: hapus akunnya, atau jalankan seed ulang dengan password kuat sebelum aplikasi dibuka untuk umum |
| Lokasi data di Singapura (F11) | Data pribadi di luar Indonesia | Kajian UU PDP, kebijakan privasi, persetujuan pengguna |
| KEK vault di secret Cloudflare (F2) | Bukan HSM | Terima untuk Phase 1, atau tambahkan KMS eksternal |

## 6. Checklist sebelum produksi

**Supabase**
- [ ] Push migrasi keamanan: `pnpm exec supabase db push --remote`
- [ ] Aktifkan *Leaked password protection*; naikkan panjang minimum password (≥ 10) dan wajibkan kombinasi karakter
- [ ] Aktifkan CAPTCHA (Turnstile) di Attack Protection, lalu isi `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- [ ] Pastikan *Confirm email* dan *Secure email change* aktif
- [ ] Gunakan JWT signing key asimetris (verifikasi lokal via JWKS); atur masa berlaku sesi dan timeout tidak aktif
- [ ] Batasi *Site URL* dan *Redirect URLs* hanya ke domain produksi
- [ ] Custom SMTP untuk email Auth (pengirim bawaan dibatasi dan tidak untuk produksi)
- [ ] Hapus atau ganti password akun demo `admin@homebudget.local`
- [ ] Aktifkan backup/PITR, *SSL enforcement*, dan *network restrictions* bila memungkinkan
- [ ] Pindahkan `btree_gist` ke schema `extensions`
- [ ] Jalankan `supabase db advisors` hingga tidak ada temuan baru

**Vercel & domain**
- [ ] Simpan env di Vercel (bukan di repo); preview deployment memakai project Supabase staging terpisah
- [ ] Aktifkan Vercel Firewall / bot protection; *Deployment Protection* untuk preview
- [ ] Domain HTTPS dengan HSTS (otomatis di Vercel); DNS-only sesuai spesifikasi B4

**Kode & dependensi**
- [ ] `pnpm audit` dan Dependabot/Renovate untuk pembaruan keamanan; lockfile selalu di-commit
- [ ] Tambahkan secret scanning (GitHub) dan cegah commit `.env`
- [ ] Uji E2E alur auth & RLS di CI sebelum deploy

**Operasional & privasi**
- [ ] Pantau log Auth (lonjakan gagal login) dan error aplikasi
- [ ] Prosedur insiden: cabut sesi (Auth → Users → sign out), rotasi key, beri tahu pengguna
- [ ] Kebijakan privasi, persetujuan pengguna, dan proses permintaan hapus/ekspor data (UU PDP)

## 7. Aturan untuk pengembang

1. Jangan pernah memakai service role / secret key di `apps/web`.
2. Setiap tabel baru: `household_id`, RLS aktif, policy berbasis `is_household_member`, composite FK.
3. Setiap mutasi uang: RPC `SECURITY DEFINER` + `set search_path = ''` + `_assert_member(...)` + `grant execute ... to authenticated`
   (jangan ke `anon`).
4. Validasi input dengan Zod di Server Action **dan** constraint/trigger di database.
5. Jangan memakai `dangerouslySetInnerHTML`, `eval`, atau skrip pihak ketiga tanpa memperbarui CSP dan review.
6. Jangan mencatat (log) data pribadi atau nominal ke layanan pihak ketiga.
7. Jalankan `pnpm db:test` dan `supabase db advisors` setelah mengubah skema.

## 8. Melaporkan kerentanan

Laporkan secara pribadi ke pemilik repository (jangan lewat issue publik). Sertakan langkah reproduksi dan dampaknya;
mohon beri waktu perbaikan sebelum dipublikasikan.
