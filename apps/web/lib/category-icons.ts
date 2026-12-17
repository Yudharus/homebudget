import {
  Baby, Bath, Bike, Book, Briefcase, Bus, Car, CircleDollarSign, Coffee, Coins, Droplet, Dumbbell, Flame, Fuel, Gamepad2,
  Gift, GraduationCap, HandCoins, HeartHandshake, HeartPulse, Home, Landmark, Laptop, Lightbulb, Package, Percent,
  PawPrint, PiggyBank, Pill, Plane, Popcorn, Receipt, Repeat, Route, Shirt, ShieldCheck, ShieldPlus, ShoppingBasket,
  ShoppingCart, Shuffle, Smartphone, SoapDispenserDroplet, Sparkles, SquareParking, Stethoscope, Store, Tag, TrainFront,
  TreePalm, TrendingUp, Tv, Users, UtensilsCrossed, Wallet, Wifi, Wrench, Zap, type LucideIcon,
} from 'lucide-react'
import { createElement } from 'react'
import type { CategoryKind } from '@homebudget/shared/types'

/** Ikon yang bisa dipilih untuk kategori. Kunci disimpan di kolom categories.icon. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  home: Home, utensils: UtensilsCrossed, basket: ShoppingBasket, cart: ShoppingCart, coffee: Coffee,
  bath: Bath, soap: SoapDispenserDroplet, sparkles: Sparkles, wifi: Wifi, zap: Zap, droplet: Droplet, flame: Flame,
  lightbulb: Lightbulb, wrench: Wrench, car: Car, fuel: Fuel, parking: SquareParking, route: Route, bus: Bus, train: TrainFront,
  bike: Bike, plane: Plane, family: Users, heart: HeartHandshake, baby: Baby, paw: PawPrint, health: HeartPulse, pill: Pill,
  doctor: Stethoscope, insurance: ShieldPlus, education: GraduationCap, book: Book, shirt: Shirt, phone: Smartphone, tv: Tv,
  game: Gamepad2, popcorn: Popcorn, palm: TreePalm, gym: Dumbbell, repeat: Repeat, receipt: Receipt, landmark: Landmark,
  percent: Percent, shuffle: Shuffle, gift: Gift, package: Package, briefcase: Briefcase, laptop: Laptop, store: Store,
  coins: Coins, handcoins: HandCoins, trending: TrendingUp, piggy: PiggyBank, shield: ShieldCheck, wallet: Wallet,
  dollar: CircleDollarSign, tag: Tag,
}
export type CategoryIconKey = keyof typeof CATEGORY_ICONS

// Tebakan dari nama untuk kategori bawaan / yang belum diberi ikon. Urutan penting: yang spesifik dulu.
const BY_NAME: [RegExp, CategoryIconKey][] = [
  [/wi-?fi|internet/i, 'wifi'], [/listrik|token|pln/i, 'zap'], [/\bair\b|pdam/i, 'droplet'], [/\bgas\b|elpiji|lpg/i, 'flame'],
  [/sabun|sampo|shampoo|pasta gigi|odol/i, 'soap'], [/tisu|wc|toilet|mandi/i, 'bath'],
  [/sewa|kontrakan|kos|rumah|kpr|iuran lingkungan|ipl/i, 'home'],
  [/makan di luar|restoran|jajan/i, 'coffee'], [/belanja|sayur|bahan makanan|groceries/i, 'basket'], [/makan/i, 'utensils'],
  [/bbm|bensin|pertalite|pertamax/i, 'fuel'], [/parkir/i, 'parking'], [/\btol\b/i, 'route'], [/transportasi umum|krl|mrt|bus|ojek/i, 'bus'],
  [/transport|kendaraan|mobil|motor/i, 'car'], [/orang tua|keluarga/i, 'family'],
  [/bunga/i, 'percent'], [/cicilan|kredit|angsuran|pinjaman/i, 'landmark'],
  [/obat|apotek/i, 'pill'], [/dokter|rumah sakit|klinik/i, 'doctor'], [/asuransi|bpjs/i, 'insurance'], [/kesehatan/i, 'health'],
  [/langganan|subscription|netflix|spotify/i, 'repeat'], [/rekreasi|liburan|wisata/i, 'palm'], [/hiburan|lifestyle/i, 'popcorn'],
  [/pendidikan|sekolah|kuliah|spp/i, 'education'], [/anak|bayi|susu/i, 'baby'], [/pakaian|baju/i, 'shirt'], [/pulsa|paket data|hp/i, 'phone'],
  [/fleksibel|lain-lain|lainnya/i, 'shuffle'], [/zakat|sedekah|donasi|infak/i, 'heart'],
  [/gaji|salary/i, 'briefcase'], [/bonus|thr/i, 'gift'], [/freelance|proyek/i, 'laptop'], [/bisnis|usaha|toko/i, 'store'],
  [/investasi|dividen/i, 'trending'], [/dana darurat/i, 'shield'], [/tabungan/i, 'piggy'], [/pemasukan/i, 'coins'],
]
const BY_KIND: Record<CategoryKind, CategoryIconKey> = { expense: 'receipt', income: 'coins', savings: 'piggy' }

export function categoryIconKey(c: { icon?: string | null; name: string; kind?: CategoryKind }): CategoryIconKey {
  if (c.icon && c.icon in CATEGORY_ICONS) return c.icon
  for (const [re, key] of BY_NAME) if (re.test(c.name)) return key
  return BY_KIND[c.kind ?? 'expense']
}

export const categoryIcon = (c: { icon?: string | null; name: string; kind?: CategoryKind }): LucideIcon => CATEGORY_ICONS[categoryIconKey(c)]

/** Subkategori: ikon sendiri → tebakan dari nama → ikon induk. */
export function subCategoryIconKey(c: { icon?: string | null; name: string; kind?: CategoryKind }, parent?: { icon?: string | null; name: string; kind?: CategoryKind }): CategoryIconKey {
  if (c.icon && c.icon in CATEGORY_ICONS) return c.icon
  for (const [re, key] of BY_NAME) if (re.test(c.name)) return key
  return parent ? categoryIconKey(parent) : BY_KIND[c.kind ?? 'expense']
}

/** Elemen ikon siap pakai (untuk props yang menerima ReactNode, mis. opsi Dropdown). */
export const iconEl = (Icon: LucideIcon | undefined, className?: string) => (Icon ? createElement(Icon, { strokeWidth: 1.75, 'aria-hidden': true, className }) : undefined)
