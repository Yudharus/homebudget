import type { CategoryColor } from '@/lib/category-colors'

/**
 * Warna khas institusi untuk kartu rekening. Hanya warna, BUKAN logo atau desain kartu asli
 * (merek dagang milik masing-masing bank; lihat design system: logo hanya bila lisensinya jelas).
 * `ink`: warna teks yang lolos kontras ≥ 4,5:1 di atas `base`. `accent`: aksen dekoratif.
 */
export type CardBrand = { key: string; base: string; accent: string; ink: 'light' | 'dark'; chip: boolean }

const BRANDS: Record<string, Omit<CardBrand, 'key' | 'chip'>> = {
  bca: { base: '#0060AF', accent: '#7FC4FF', ink: 'light' },
  mandiri: { base: '#0B2F63', accent: '#FFB81C', ink: 'light' },
  bri: { base: '#00529C', accent: '#F37021', ink: 'light' },
  bni: { base: '#00677F', accent: '#F15A23', ink: 'light' },
  bsi: { base: '#00857C', accent: '#F2B035', ink: 'light' },
  btn: { base: '#0B3C7D', accent: '#F7C600', ink: 'light' },
  cimb: { base: '#7A0019', accent: '#E8A0A8', ink: 'light' },
  permata: { base: '#1E4F9C', accent: '#4FC3C4', ink: 'light' },
  danamon: { base: '#E1251B', accent: '#FFB4A8', ink: 'light' },
  jago: { base: '#F9B000', accent: '#FFE07A', ink: 'dark' },
  seabank: { base: '#E85A0C', accent: '#FFC59E', ink: 'dark' },
  jenius: { base: '#00A3E0', accent: '#B5ECFF', ink: 'dark' },
  blu: { base: '#1E4DE0', accent: '#8FB2FF', ink: 'light' },
  neo: { base: '#F2A900', accent: '#FFE38A', ink: 'dark' },
  allo: { base: '#E40046', accent: '#FF9FB9', ink: 'light' },
  wise: { base: '#9FE870', accent: '#163300', ink: 'dark' },
  gopay: { base: '#00AED6', accent: '#B8F0FF', ink: 'dark' },
  ovo: { base: '#4C3494', accent: '#B9A2E0', ink: 'light' },
  dana: { base: '#108EE9', accent: '#BFE3FF', ink: 'dark' },
  shopeepay: { base: '#EE4D2D', accent: '#FFC2B4', ink: 'dark' },
  linkaja: { base: '#E31E24', accent: '#FFB3B5', ink: 'light' },
  bibit: { base: '#00A86B', accent: '#B4F0D6', ink: 'dark' },
  ajaib: { base: '#2A63F6', accent: '#A9C2FF', ink: 'light' },
  flip: { base: '#FF6D00', accent: '#FFD0A8', ink: 'dark' },
}

const ALIASES: [RegExp, string][] = [
  [/\bbca\b|bank central asia/i, 'bca'], [/mandiri|livin/i, 'mandiri'], [/\bbri\b|bank rakyat|brimo/i, 'bri'],
  [/\bbni\b|bank negara/i, 'bni'], [/\bbsi\b|syariah indonesia/i, 'bsi'], [/\bbtn\b|tabungan negara/i, 'btn'],
  [/cimb|octo/i, 'cimb'], [/permata/i, 'permata'], [/danamon/i, 'danamon'], [/jago/i, 'jago'], [/sea ?bank/i, 'seabank'],
  [/jenius|btpn/i, 'jenius'], [/\bblu\b|bca digital/i, 'blu'], [/\bneo\b|neobank/i, 'neo'], [/allo/i, 'allo'], [/wise/i, 'wise'],
  [/gopay|gojek/i, 'gopay'], [/\bovo\b/i, 'ovo'], [/\bdana\b/i, 'dana'], [/shopee ?pay/i, 'shopeepay'], [/link ?aja/i, 'linkaja'],
  [/bibit/i, 'bibit'], [/ajaib/i, 'ajaib'], [/\bflip\b/i, 'flip'],
]

// Rekening tanpa institusi yang dikenali: warna rekening dari palet Sage spectrum (versi gelap, teks putih ≥ 5:1).
const PALETTE: Record<CategoryColor | 'sage', string> = {
  lavender: '#5B45A0', sky: '#2A69A3', amber: '#8A5E0E', teal: '#1B7469', rose: '#A83E70',
  peach: '#9E4D27', lime: '#56701A', periwinkle: '#4854BA', sage: '#3A7752',
}

export function cardBrand(a: { institution?: string | null; name: string; accountType: string; color: CategoryColor | 'sage' }): CardBrand {
  const chip = a.accountType === 'bank' || a.accountType === 'credit_card'
  for (const src of [a.institution, a.name]) {
    if (!src) continue
    const hit = ALIASES.find(([re]) => re.test(src))
    if (hit) return { key: hit[1], chip, ...BRANDS[hit[1]] }
  }
  return { key: a.color, base: PALETTE[a.color], accent: '#FFFFFF', ink: 'light', chip }
}
