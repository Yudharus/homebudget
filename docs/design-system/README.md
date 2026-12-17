# Kas Serumah Dark

Design system untuk **Kas Serumah**, aplikasi keuangan rumah tangga (web, mobile-first). Temanya gelap dan tenang: latar **nyaris hitam** dengan sedikit rona hijau (bukan hitam murni `#000`) dengan aksen **hijau sage** yang diredam (bukan hijau neon). Sistem ini dibuat untuk dipakai di Next.js + Tailwind v4 dengan struktur **Atomic Design** (atoms → molecules → organisms → templates → pages).

> **Versi token: 5** (`packages/design-tokens/tokens.json`, salinan di folder ini). Perubahan sejak v1: palet **Sage spectrum** (v2), **mode terang** (v3), **glass container** (v4), **motion** (v5). Lihat bagian [Pembaruan implementasi](#pembaruan-implementasi-v2v5) di bawah.

> Struktur dokumentasi dan kategori komponen mengacu pada CollectiveKit (Getting Started, Navigation, Wayfinding, Data Display, Functional Components). Nilai token, warna, dan komponen di sini dibuat khusus untuk Kas Serumah.

## Prinsip

1. **Angka dulu, dekorasi belakangan.** Nominal adalah isi utama. Gunakan `tabular-nums`, kontras tinggi (`ink`), dan jangan menaruh angka di atas gambar atau gradien.
2. **Arah uang tidak pernah hanya warna.** Pemasukan = tanda **+**, ikon panah masuk, warna `income`. Pengeluaran = tanda **−**, ikon panah keluar, warna `expense`. Kedua warna juga berbeda tingkat terang (luminans 0,61 vs 0,41), sehingga tetap terbedakan oleh pengguna buta warna merah-hijau.
3. **Kedalaman dari permukaan, bukan bayangan.** Empat tingkat `bg-000` → `bg-300`. Bayangan hanya untuk elemen melayang (sheet, menu, FAB).
4. **Hijau itu mahal.** `primary` hanya dipakai untuk satu aksi utama per layar, item navigasi aktif, dan progres normal. Sisanya netral.
5. **Jujur pada data.** Status kosong atau belum cukup ditampilkan sebagai "—" atau "Data belum cukup", tidak pernah sebagai 0. Kekurangan anggaran ditampilkan merah dengan jumlahnya.

## Warna

Dua tema: **Gelap** (default, tabel di bawah) dan **Terang** (lihat [Mode terang](#mode-terang-v3)). Semua kombinasi teks sudah dicek ≥ 4,5:1, dan batas kontrol, fokus, ikon, serta seri grafik ≥ 3:1.

| Peran | Token | Nilai | Dipakai untuk |
|---|---|---|---|
| Latar halaman | `bg-000` | #070908 | body |
| Permukaan | `bg-100` | #0D110F | kartu, nav, list |
| Terangkat | `bg-200` | #131815 | input, sheet, chip |
| Interaksi | `bg-300` | #1B211D | hover, track progress |
| Hairline | `line` | #222A25 | pemisah (dekoratif) |
| Batas kontrol | `line-strong` | #5F6C65 | input, checkbox (≥ 3:1) |
| Teks | `ink` / `ink-muted` / `ink-subtle` | #E7ECE9 / #A9B4AE / #87938C | utama / sekunder / placeholder |
| Brand | `sage-300…900`, `primary` | #8DBF9E | aksi utama, nav aktif |
| Teks di atas primary | `on-primary` | #070908 | **tidak** putih |
| Uang | `income` / `expense` | #A6D9B5 / #F0937F | nominal bertanda |
| Status | `danger`, `warning`, `info` (+ `-subtle`) | | alert, badge |
| Grafik | `chart-1…6` | | seri grafik, berbeda tingkat terang, selalu berlabel |

Aturan: komponen hanya merujuk token semantik (`primary`, `ink-muted`, `bg-200`), tidak pernah nilai hex atau skala `sage-*` secara langsung, kecuali `sage-900` lewat `primary-subtle`.

## Tipografi

- **Plus Jakarta Sans** (Google Fonts, 400/500/600/700) untuk semua teks dan nominal. Angka selalu `font-variant-numeric: tabular-nums`.
- **JetBrains Mono** 500 hanya untuk nomor referensi mutasi dan ID transaksi.
- Skala: `display-xl` 40 · `display` 32 · `h1` 24 · `h2` 20 · `h3` 17 · `body` 15 · `body-sm` 13 · `label` 13 · `caption` 12 · `overline` 11 (kapital, tracking 0,08em).
- Bahasa UI: Indonesia, kapital hanya di awal kalimat ("Tambah transaksi", bukan "Tambah Transaksi"). Nama fitur produk boleh tetap Inggris jika sudah menjadi istilah di app (Home, History, Accounts, More).

## Spasi, radius, ukuran

- Grid 4px: `space-1` 4 … `space-12` 48. Margin halaman mobile `space-4`, padding kartu `space-4` (mobile) / `space-6` (desktop).
- Radius: `radius-sm` 8 (badge, checkbox), `radius-md` 12 (tombol, input), `radius-lg` 16 (kartu), `radius-xl` 24 (sheet, kartu hero), `radius-full` (pill).
- Kontrol: `control-md` 44px default (target sentuh), `control-lg` 52px di bottom sheet, `control-sm` 32px hanya di desktop.

## Akses & keamanan di UI

Tidak ada peran (owner/admin), tidak ada undangan anggota, dan tidak ada MFA/OTP. Satu household = satu akun login, sehingga semua menu dan tombol selalu tampil sama, jadi tidak ada state "tidak punya izin" atau gembok peran di komponen. Tindakan berisiko (hapus household, hapus dokumen, batalkan transaksi) cukup memakai Button `danger` dengan dialog konfirmasi ketik nama.

## Fokus & aksesibilitas

- Fokus keyboard: `focus-ring` (2px celah `bg-000` + 2px `focus`) pada semua elemen interaktif. Jangan menghapus outline tanpa penggantinya.
- Ikon tanpa teks wajib punya `aria-label`. Progress wajib punya teks persen.
- Hormati `prefers-reduced-motion`: transisi sheet dan progress dimatikan.

## Ikon

Set ikon **lucide-react**, stroke 1,75, ukuran 20px (16px di badge dan tag, 24px di bottom nav dan FAB). Warna ikon mengikuti teks (`currentColor`). Belum ada logo resmi Kas Serumah, jadi untuk sementara wordmark berupa teks "Kas Serumah" (h3, 700) dengan tanda kotak 2×2 (sage, sky, peach, lavender).

Ikon kategori: 57 ikon lucide yang bisa dipilih per kategori (disimpan di `categories.icon`); kategori bawaan mendapat ikon otomatis dari namanya (mis. Wi-Fi, Listrik, BBM, Obat, Gaji). Daftar ada di `apps/web/lib/category-icons.ts`.

## Komponen (Atomic Design)

| Lapisan | Komponen di sistem ini | Padanan CollectiveKit |
|---|---|---|
| Atoms | Button, IconButton, Link, Input, TextArea, SelectionControls, Badge, Avatar, Money, Progress, Loader, Keyline, Tooltip | Button, Button Icon, Link, Input, Text Area, Checkbox/Radio/Switch, Badge/Tag, Avatar, Progress Bar/Circle/Half-Circle, Loader, Keyline |
| Molecules | Field, AmountField, Dropdown, DatePicker, SegmentedTabs, Tabs, Breadcrumbs, Pagination, **AccountCard** (menggantikan AccountChip), TransactionRow, BudgetProgressRow, StatTile, Alert, Toast, FileDropzone, ReorderableList, EmptyState, SectionHeader, **SpectrumBar, ThemeToggle, IconPicker, ColorPicker, Sheet** | Field, Label, Dropdown, Menu, Multi-Select Searchable, Date Picker, Button Group, In-Page Navigation, Breadcrumbs, Pagination, List, Alerts, File Upload, Reorderable List, Section header |
| Organisms | TopBar, BottomNav, SideNav, MoreMenu, AccountCarousel, **InstitutionPicker**, TransactionForm, LoanCard, ImportPreviewTable, VaultFileGrid, NetWorthChart, EmergencyFundGauge, HealthScoreCard, **CashflowTrendChart, BudgetVsActualChart, AllocationDonut** | Top Navigation, Tab Bar, Side Navigation, Carousel |
| Templates | AppShell, AuthLayout | — |

Preview di sini berupa HTML/CSS statis (`components/bundle.css`, prefix `hb-`). Implementasi React-nya berada di `apps/web/components/{atoms,molecules,organisms,templates}/` dengan nama yang sama. Aturan dependensi antarlapisan ada di dokumen spesifikasi teknis (bagian B6).

## Memakai token di kode

1. `packages/design-tokens/tokens.json` adalah salinan `tokens.json` sistem ini dan menjadi sumber tunggal.
2. Build step menghasilkan `tokens.css` (`--bg-000`, `--primary`, … di `:root`) dan blok `@theme` Tailwind v4 (`--color-primary: var(--primary)` dan seterusnya), sehingga kelas seperti `bg-bg-100`, `text-ink-muted`, dan `rounded-radius-lg` tersedia.
3. Tema terang: token yang punya field `light` dikeluarkan ke blok `[data-theme='light']`; komponen tidak berubah, hanya nilai token. Utility tambahan di `apps/web/app/globals.css`: `surface`, `surface-nav`, `surface-sheet` (glass), `tabular`, `overline-label`, `no-scrollbar`, `stagger`, dan animasi `animate-page-in`, `animate-pop-in`, `animate-rise`, `animate-grow-x`, `animate-icon-in`.
4. Phase 2 (React Native) membaca `tokens.json` yang sama.

## Belum tercakup

Logo resmi belum ada. Avatar Label, Loader Overlay, Checkbox Group, dan Footer dari CollectiveKit tidak dibuat preview terpisah karena cukup tersusun dari Avatar, Loader, SelectionControls, dan Link.


---

## Pembaruan implementasi (v2–v5)

### Palet Sage spectrum (v2)

Sage tetap identitas: aksi utama, item aktif, dan **pemasukan**. Coral tetap **pengeluaran**. Ditambah 8 warna kategori `cat-*` (+ `cat-*-subtle` untuk latar ubin) yang sengaja berbeda dari sage dan coral agar tidak terbaca sebagai arah uang. Semua ≥ 7:1 di permukaan gelap.

| Token | Gelap | Terang | Contoh pemakaian bawaan |
|---|---|---|---|
| `cat-lavender` | #B9A2E0 | #6E4FB0 | Rumah / tempat tinggal, menu Accounts |
| `cat-sky` | #8FB4D8 | #2A69A3 | Tagihan rumah, menu History, transfer |
| `cat-amber` | #E6B566 | #8A5E0E | Transportasi, menu Budgets |
| `cat-teal` | #6CC4B8 | #1B7469 | Kesehatan & kebersihan |
| `cat-rose` | #E89AB8 | #A83E70 | Keluarga / orang tua |
| `cat-peach` | #F2B48C | #9E4D27 | Makanan, menu Kategori |
| `cat-lime` | #BFD27A | #56701A | Hiburan & gaya hidup |
| `cat-periwinkle` | #9AA6F0 | #4854BA | Cicilan & kewajiban |

Aturan:
- Warna kategori dipakai untuk **identitas** (ikon kategori, menu, judul bagian, grafik, progress normal), bukan untuk status. Status tetap `warning` (≥ 80%) dan `danger` (lewat batas).
- Warna disimpan di `categories.color`; subkategori mewarisi induknya. Kategori bawaan mendapat warna dari namanya.
- Grafik memakai warna kategori yang sama dengan daftar & ikon agar konsisten di semua tampilan.

### Mode terang (v3)

Mode gelap tetap default. Mode terang memakai putih gading bernuansa sage, bukan putih murni.

| Peran | Token | Terang |
|---|---|---|
| Latar halaman | `bg-000` | #F4F7F3 (+ gradasi spektrum samar) |
| Kartu | `bg-100` | #FFFFFF |
| Input, chip | `bg-200` | #EEF3EC |
| Hover, track | `bg-300` | #E2E9E0 |
| Garis / batas kontrol | `line` / `line-strong` | #D3DCD1 / #7D8A82 |
| Teks | `ink` / `ink-muted` / `ink-subtle` | #15201A / #4A5850 / #59675F |
| Aksi utama | `primary` + `on-primary` | #3A7752 + **putih** (di terang teks di atas primary putih) |
| Uang | `income` / `expense` | #267247 / #AE4530 |
| Status | `danger` / `warning` / `info` | #B8382A / #8A5E0E / #2C6196 |

Semua teks ≥ 4,5:1 di keempat permukaan. Pilihan tema disimpan di cookie `hb-theme` dan dibaca di server (tanpa kedip).

### Glass container (v4)

| Token / utility | Gelap | Terang |
|---|---|---|
| `glass` / `surface` | #0D110F (padat) | rgba(255,255,255,0.62) + `blur(18px) saturate(160%)` |
| `glass-nav` / `surface-nav` | rgba(13,17,15,0.95) | rgba(255,255,255,0.7) + blur |
| `glass-sheet` / `surface-sheet` | #131815 | rgba(250,252,249,0.86) + blur |
| `glass-border` | #222A25 | rgba(21,32,26,0.12) |
| `shadow-glass` | none | kilau putih di tepi atas + bayangan lembut |

Kartu memakai `surface`; sidebar/TopBar/bottom nav `surface-nav`; bottom sheet & menu `surface-sheet`. Di mode gelap tampilannya identik dengan v1.

### Motion (v5)

| Token | Nilai | Untuk |
|---|---|---|
| `duration-fast` | 120ms | Hover, tekan tombol (`active:scale-[0.98]`) |
| `duration-base` | 200ms | Menu dropdown & alert (`animate-pop-in`), ikon tema (`animate-icon-in`) |
| `duration-slow` | 320ms | Transisi halaman (`animate-page-in`), kartu masuk bertahap (`animate-rise` + `stagger`, 40 ms per item, maks. 240 ms) |
| `duration-progress` | 600ms | Progress bar & batang alokasi (`animate-grow-x`), grafik |
| `ease-out` | cubic-bezier(0.2, 0.8, 0.2, 1) | Elemen masuk |
| `ease-standard` | cubic-bezier(0.4, 0, 0.2, 1) | Perubahan state |

Aturan: hanya `opacity` dan `transform`; tidak ada animasi berulang selain skeleton loading; semua animasi dan jeda dimatikan saat `prefers-reduced-motion: reduce`.

### Kartu rekening (AccountCard)

Rekening tampil sebagai kartu (rasio 1,586:1) dengan gradasi warna khas institusi, ornamen lingkaran, chip untuk bank & kartu kredit, monogram teks, dan saldo. **Tidak memakai logo atau desain kartu asli** (merek dagang bank). Daftar 37 institusi dan warnanya ada di `apps/web/lib/institution-brands.ts`; warna teks (putih/gelap) dipilih agar ≥ 4,5:1. Institusi buatan pengguna memakai warna kartu pilihan (`accounts.color`, palet `cat-*` versi gelap).

### Dropdown

Pemicu berbentuk Input + chevron. Desktop: menu melayang (`surface-sheet`, `shadow-2`, `animate-pop-in`). Mobile: bottom sheet (bersarang bila dibuka dari sheet lain). Lebih dari 8 item: kolom pencarian. Item bisa berisi ikon, meta di kanan, menjorok (subkategori), dan tombol **Tambah** di bawah daftar (`onCreate`) yang membawa teks pencarian.
