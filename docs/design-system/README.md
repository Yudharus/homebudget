# HomeBudget Dark

Design system untuk **HomeBudget**, aplikasi keuangan rumah tangga (web, mobile-first). Temanya gelap dan tenang: latar **nyaris hitam** dengan sedikit rona hijau (bukan hitam murni `#000`) dengan aksen **hijau sage** yang diredam (bukan hijau neon). Sistem ini dibuat untuk dipakai di Next.js + Tailwind v4 + shadcn/ui dengan struktur **Atomic Design** (atoms → molecules → organisms → templates → pages).

> Struktur dokumentasi dan kategori komponen mengacu pada CollectiveKit (Getting Started, Navigation, Wayfinding, Data Display, Functional Components). Nilai token, warna, dan komponen di sini dibuat khusus untuk HomeBudget.

## Prinsip

1. **Angka dulu, dekorasi belakangan.** Nominal adalah isi utama. Gunakan `tabular-nums`, kontras tinggi (`ink`), dan jangan menaruh angka di atas gambar atau gradien.
2. **Arah uang tidak pernah hanya warna.** Pemasukan = tanda **+**, ikon panah masuk, warna `income`. Pengeluaran = tanda **−**, ikon panah keluar, warna `expense`. Kedua warna juga berbeda tingkat terang (luminans 0,61 vs 0,41), sehingga tetap terbedakan oleh pengguna buta warna merah-hijau.
3. **Kedalaman dari permukaan, bukan bayangan.** Empat tingkat `bg-000` → `bg-300`. Bayangan hanya untuk elemen melayang (sheet, menu, FAB).
4. **Hijau itu mahal.** `primary` hanya dipakai untuk satu aksi utama per layar, item navigasi aktif, dan progres normal. Sisanya netral.
5. **Jujur pada data.** Status kosong atau belum cukup ditampilkan sebagai "—" atau "Data belum cukup", tidak pernah sebagai 0. Kekurangan anggaran ditampilkan merah dengan jumlahnya.

## Warna

Satu tema: **Dark**. Semua kombinasi teks sudah dicek ≥ 4,5:1, dan batas kontrol, fokus, ikon, serta seri grafik ≥ 3:1.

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

Set ikon **lucide-react**, stroke 1,75, ukuran 20px (16px di badge dan tag, 24px di bottom nav dan FAB). Warna ikon mengikuti teks (`currentColor`). Belum ada logo resmi HomeBudget, jadi untuk sementara wordmark berupa teks "HomeBudget" (h3, 700) dengan tanda kotak `primary` di SideNav.

## Komponen (Atomic Design)

| Lapisan | Komponen di sistem ini | Padanan CollectiveKit |
|---|---|---|
| Atoms | Button, IconButton, Link, Input, TextArea, SelectionControls, Badge, Avatar, Money, Progress, Loader, Keyline, Tooltip | Button, Button Icon, Link, Input, Text Area, Checkbox/Radio/Switch, Badge/Tag, Avatar, Progress Bar/Circle/Half-Circle, Loader, Keyline |
| Molecules | Field, AmountField, Dropdown, DatePicker, SegmentedTabs, Tabs, Breadcrumbs, Pagination, AccountChip, TransactionRow, BudgetProgressRow, StatTile, Alert, Toast, FileDropzone, ReorderableList, EmptyState, SectionHeader | Field, Label, Dropdown, Menu, Multi-Select Searchable, Date Picker, Button Group, In-Page Navigation, Breadcrumbs, Pagination, List, Alerts, File Upload, Reorderable List, Section header |
| Organisms | TopBar, BottomNav, SideNav, MoreMenu, AccountCarousel, TransactionForm, LoanCard, ImportPreviewTable, VaultFileGrid, NetWorthChart, EmergencyFundGauge, HealthScoreCard | Top Navigation, Tab Bar, Side Navigation, Carousel |
| Templates | AppShell, AuthLayout | — |

Preview di sini berupa HTML/CSS statis (`components/bundle.css`, prefix `hb-`). Implementasi React-nya berada di `apps/web/components/{atoms,molecules,organisms,templates}/` dengan nama yang sama. Aturan dependensi antarlapisan ada di dokumen spesifikasi teknis (bagian B6).

## Memakai token di kode

1. `packages/design-tokens/tokens.json` adalah salinan `tokens.json` sistem ini dan menjadi sumber tunggal.
2. Build step menghasilkan `tokens.css` (`--bg-000`, `--primary`, … di `:root`) dan blok `@theme` Tailwind v4 (`--color-primary: var(--primary)` dan seterusnya), sehingga kelas seperti `bg-bg-100`, `text-ink-muted`, dan `rounded-radius-lg` tersedia.
3. Variabel tema shadcn (`--background`, `--card`, `--primary`, `--ring`, …) dipetakan ke token ini di `globals.css`, sehingga *primitives* Radix langsung bertema gelap.
4. Phase 2 (React Native) membaca `tokens.json` yang sama.

## Belum tercakup

Light theme sengaja belum dibuat (Phase 1 hanya tema gelap). Logo resmi juga belum ada. Avatar Label, Loader Overlay, Checkbox Group, dan Footer dari CollectiveKit tidak dibuat preview terpisah karena cukup tersusun dari Avatar, Loader, SelectionControls, dan Link.
