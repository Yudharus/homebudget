import type { Category, CategoryKind } from '@homebudget/shared/types'
import { categoryIconKey, subCategoryIconKey } from '@/lib/category-icons'

/** Palet Sage spectrum: warna kategori. Kunci disimpan di kolom categories.color / accounts.color. */
export const CATEGORY_COLORS = ['lavender', 'sky', 'amber', 'teal', 'rose', 'peach', 'lime', 'periwinkle'] as const
export type CategoryColor = (typeof CATEGORY_COLORS)[number]

export const COLOR_LABEL: Record<CategoryColor, string> = {
  lavender: 'Lavender', sky: 'Biru langit', amber: 'Amber', teal: 'Teal', rose: 'Mawar', peach: 'Peach', lime: 'Lime', periwinkle: 'Periwinkle',
}

// Nama kelas ditulis utuh agar terbaca pemindai Tailwind.
export const colorClass: Record<CategoryColor, { text: string; tile: string; solid: string; ring: string }> = {
  lavender: { text: 'text-cat-lavender', tile: 'bg-cat-lavender-subtle text-cat-lavender', solid: 'bg-cat-lavender', ring: 'ring-cat-lavender' },
  sky: { text: 'text-cat-sky', tile: 'bg-cat-sky-subtle text-cat-sky', solid: 'bg-cat-sky', ring: 'ring-cat-sky' },
  amber: { text: 'text-cat-amber', tile: 'bg-cat-amber-subtle text-cat-amber', solid: 'bg-cat-amber', ring: 'ring-cat-amber' },
  teal: { text: 'text-cat-teal', tile: 'bg-cat-teal-subtle text-cat-teal', solid: 'bg-cat-teal', ring: 'ring-cat-teal' },
  rose: { text: 'text-cat-rose', tile: 'bg-cat-rose-subtle text-cat-rose', solid: 'bg-cat-rose', ring: 'ring-cat-rose' },
  peach: { text: 'text-cat-peach', tile: 'bg-cat-peach-subtle text-cat-peach', solid: 'bg-cat-peach', ring: 'ring-cat-peach' },
  lime: { text: 'text-cat-lime', tile: 'bg-cat-lime-subtle text-cat-lime', solid: 'bg-cat-lime', ring: 'ring-cat-lime' },
  periwinkle: { text: 'text-cat-periwinkle', tile: 'bg-cat-periwinkle-subtle text-cat-periwinkle', solid: 'bg-cat-periwinkle', ring: 'ring-cat-periwinkle' },
}
/** Untuk SVG/grafik (Recharts) yang butuh nilai warna, bukan kelas. */
export const colorVar = (c: CategoryColor) => `var(--cat-${c})`

const isColor = (v: unknown): v is CategoryColor => typeof v === 'string' && (CATEGORY_COLORS as readonly string[]).includes(v)

// Warna bawaan untuk kategori default, dari nama.
const BY_NAME: [RegExp, CategoryColor][] = [
  [/kontrakan|rumah tangga|sewa|kpr|tempat tinggal/i, 'lavender'],
  [/kebutuhan rumah|listrik|wi-?fi|\bair\b|\bgas\b|tagihan|utilitas/i, 'sky'],
  [/makan|belanja|sayur|dapur/i, 'peach'],
  [/transport|bbm|parkir|\btol\b|kendaraan/i, 'amber'],
  [/wc|sabun|sampo|tisu|kesehatan|obat|dokter|asuransi/i, 'teal'],
  [/orang tua|keluarga|anak|zakat|sedekah/i, 'rose'],
  [/hiburan|lifestyle|langganan|rekreasi/i, 'lime'],
  [/cicilan|bunga|pinjaman|kredit/i, 'periwinkle'],
  [/gaji/i, 'teal'], [/bonus/i, 'amber'], [/freelance/i, 'sky'], [/bisnis/i, 'peach'],
  [/dana darurat/i, 'rose'], [/tabungan/i, 'lavender'], [/fleksibel/i, 'lime'],
]

/** Hash stabil nama → warna, untuk kategori/rekening tanpa warna & tanpa kecocokan nama. */
export function hashColor(seed: string): CategoryColor {
  let h = 0
  for (const ch of seed.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return CATEGORY_COLORS[h % CATEGORY_COLORS.length]
}

export function categoryColorKey(c: { color?: string | null; name: string }): CategoryColor {
  if (isColor(c.color)) return c.color
  for (const [re, key] of BY_NAME) if (re.test(c.name)) return key
  return hashColor(c.name)
}

/** Subkategori mewarisi warna induknya, kecuali diberi warna sendiri. */
export const subCategoryColorKey = (c: { color?: string | null }, parent: { color?: string | null; name: string }): CategoryColor =>
  isColor(c.color) ? c.color : categoryColorKey(parent)

export const accountColorKey = (a: { color?: string | null; name: string }): CategoryColor => (isColor(a.color) ? a.color : hashColor(a.name))
/** Rekening tunai tanpa warna pilihan memakai sage. */
export const accountCardColor = (a: { color?: string | null; name: string; account_type: string }): CategoryColor | 'sage' =>
  isColor(a.color) ? a.color : a.account_type === 'cash' ? 'sage' : hashColor(a.name)

export type CategoryStyle = { icon: string; color: CategoryColor; kind: CategoryKind }

/** Peta id kategori → ikon & warna (subkategori memperhitungkan induknya). Data biasa, aman dikirim ke Client Component. */
export function categoryStyleMap(categories: Category[]): Record<string, CategoryStyle> {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const out: Record<string, CategoryStyle> = {}
  for (const c of categories) {
    const p = c.parent_id ? byId.get(c.parent_id) : undefined
    out[c.id] = p
      ? { icon: subCategoryIconKey(c, p), color: subCategoryColorKey(c, p), kind: c.kind }
      : { icon: categoryIconKey(c), color: categoryColorKey(c), kind: c.kind }
  }
  return out
}

/** Aksen aplikasi (Sage spectrum): sage = identitas/aksi utama, sisanya warna spektrum. */
export type Accent = CategoryColor | 'sage' | 'coral'
const extra = {
  sage: { text: 'text-primary-ink', tile: 'bg-primary-subtle text-primary-ink', solid: 'bg-primary', ring: 'ring-primary' },
  coral: { text: 'text-expense', tile: 'bg-expense-subtle text-expense', solid: 'bg-expense', ring: 'ring-expense' },
}
export const accentClass = (a: Accent) => (a === 'sage' || a === 'coral' ? extra[a] : colorClass[a])
