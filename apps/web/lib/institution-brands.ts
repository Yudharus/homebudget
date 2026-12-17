import type { CategoryColor } from '@/lib/category-colors'

/**
 * Daftar institusi + warna khas untuk kartu rekening. Hanya warna, BUKAN logo atau desain kartu asli
 * (merek dagang milik masing-masing bank; lihat design system: logo hanya bila lisensinya jelas).
 * `ink`: warna teks yang lolos kontras ≥ 4,5:1 di atas `base`. `accent`: aksen dekoratif.
 */
export type InstitutionKind = 'bank' | 'e_wallet' | 'investment'
export type CardBrand = { key: string; base: string; accent: string; ink: 'light' | 'dark'; chip: boolean }
type Institution = { label: string; kind: InstitutionKind; base: string; accent: string; ink: 'light' | 'dark'; match: RegExp }

export const INSTITUTIONS: Record<string, Institution> = {
  bca: { label: 'BCA', kind: 'bank', base: '#0060AF', accent: '#7FC4FF', ink: 'light', match: /\bbca\b|bank central asia/i },
  mandiri: { label: 'Mandiri', kind: 'bank', base: '#0B2F63', accent: '#FFB81C', ink: 'light', match: /mandiri|livin/i },
  bri: { label: 'BRI', kind: 'bank', base: '#00529C', accent: '#F37021', ink: 'light', match: /\bbri\b|bank rakyat|brimo/i },
  bni: { label: 'BNI', kind: 'bank', base: '#00677F', accent: '#F15A23', ink: 'light', match: /\bbni\b|bank negara/i },
  bsi: { label: 'BSI', kind: 'bank', base: '#00857C', accent: '#F2B035', ink: 'light', match: /\bbsi\b|syariah indonesia/i },
  btn: { label: 'BTN', kind: 'bank', base: '#0B3C7D', accent: '#F7C600', ink: 'light', match: /\bbtn\b|tabungan negara/i },
  cimb: { label: 'CIMB Niaga', kind: 'bank', base: '#7A0019', accent: '#E8A0A8', ink: 'light', match: /cimb|octo/i },
  permata: { label: 'Permata', kind: 'bank', base: '#1E4F9C', accent: '#4FC3C4', ink: 'light', match: /permata/i },
  danamon: { label: 'Danamon', kind: 'bank', base: '#E1251B', accent: '#FFB4A8', ink: 'light', match: /danamon/i },
  maybank: { label: 'Maybank', kind: 'bank', base: '#FFC72C', accent: '#1A1A1A', ink: 'dark', match: /maybank|bii\b/i },
  ocbc: { label: 'OCBC', kind: 'bank', base: '#D71F26', accent: '#FFB3B0', ink: 'light', match: /ocbc|nyala/i },
  uob: { label: 'UOB', kind: 'bank', base: '#005EB8', accent: '#E5202E', ink: 'light', match: /\buob\b|tmrw/i },
  panin: { label: 'Panin', kind: 'bank', base: '#0057A8', accent: '#9CC9F5', ink: 'light', match: /panin/i },
  mega: { label: 'Bank Mega', kind: 'bank', base: '#F7941D', accent: '#FFE0B8', ink: 'dark', match: /\bmega\b/i },
  sinarmas: { label: 'Sinarmas', kind: 'bank', base: '#C8102E', accent: '#FFB0BC', ink: 'light', match: /sinarmas/i },
  bjb: { label: 'BJB', kind: 'bank', base: '#005BAA', accent: '#F9C80E', ink: 'light', match: /\bbjb\b/i },
  dki: { label: 'Bank DKI', kind: 'bank', base: '#E4002B', accent: '#FFB3C0', ink: 'light', match: /bank dki|\bdki\b/i },
  muamalat: { label: 'Muamalat', kind: 'bank', base: '#5B2C83', accent: '#F2B035', ink: 'light', match: /muamalat/i },
  dbs: { label: 'DBS', kind: 'bank', base: '#D8001B', accent: '#FFB0B8', ink: 'light', match: /\bdbs\b|digibank/i },
  hsbc: { label: 'HSBC', kind: 'bank', base: '#DB0011', accent: '#FFB0B5', ink: 'light', match: /hsbc/i },
  jago: { label: 'Bank Jago', kind: 'bank', base: '#F9B000', accent: '#FFE07A', ink: 'dark', match: /jago/i },
  seabank: { label: 'SeaBank', kind: 'bank', base: '#E85A0C', accent: '#FFC59E', ink: 'dark', match: /sea ?bank/i },
  jenius: { label: 'Jenius', kind: 'bank', base: '#00A3E0', accent: '#B5ECFF', ink: 'dark', match: /jenius|btpn\b/i },
  blu: { label: 'blu', kind: 'bank', base: '#1E4DE0', accent: '#8FB2FF', ink: 'light', match: /\bblu\b|bca digital/i },
  neo: { label: 'Bank Neo', kind: 'bank', base: '#F2A900', accent: '#FFE38A', ink: 'dark', match: /\bneo\b|neobank/i },
  allo: { label: 'Allo Bank', kind: 'bank', base: '#E40046', accent: '#FF9FB9', ink: 'light', match: /allo/i },
  superbank: { label: 'Superbank', kind: 'bank', base: '#7B2FF7', accent: '#D5BFFF', ink: 'light', match: /superbank/i },
  krom: { label: 'Krom', kind: 'bank', base: '#3E2CD2', accent: '#B7AEFF', ink: 'light', match: /\bkrom\b/i },
  wise: { label: 'Wise', kind: 'bank', base: '#9FE870', accent: '#163300', ink: 'dark', match: /wise/i },
  gopay: { label: 'GoPay', kind: 'e_wallet', base: '#00AED6', accent: '#B8F0FF', ink: 'dark', match: /gopay|gojek/i },
  ovo: { label: 'OVO', kind: 'e_wallet', base: '#4C3494', accent: '#B9A2E0', ink: 'light', match: /\bovo\b/i },
  dana: { label: 'DANA', kind: 'e_wallet', base: '#108EE9', accent: '#BFE3FF', ink: 'dark', match: /\bdana\b/i },
  shopeepay: { label: 'ShopeePay', kind: 'e_wallet', base: '#EE4D2D', accent: '#FFC2B4', ink: 'dark', match: /shopee ?pay/i },
  linkaja: { label: 'LinkAja', kind: 'e_wallet', base: '#E31E24', accent: '#FFB3B5', ink: 'light', match: /link ?aja/i },
  flip: { label: 'Flip', kind: 'e_wallet', base: '#FF6D00', accent: '#FFD0A8', ink: 'dark', match: /\bflip\b/i },
  bibit: { label: 'Bibit', kind: 'investment', base: '#00A86B', accent: '#B4F0D6', ink: 'dark', match: /bibit/i },
  ajaib: { label: 'Ajaib', kind: 'investment', base: '#2A63F6', accent: '#A9C2FF', ink: 'light', match: /ajaib/i },
}

export const INSTITUTION_KIND_LABEL: Record<InstitutionKind, string> = { bank: 'Bank', e_wallet: 'Dompet digital', investment: 'Investasi' }

/** Kunci institusi yang dikenali dari teks bebas (kolom institusi atau nama rekening). */
export function matchInstitution(text: string | null | undefined): string | null {
  if (!text) return null
  for (const [key, i] of Object.entries(INSTITUTIONS)) if (i.match.test(text)) return key
  return null
}

// Rekening tanpa institusi yang dikenali: warna rekening dari palet Sage spectrum (versi gelap, teks putih ≥ 5:1).
export const CARD_PALETTE: Record<CategoryColor | 'sage', string> = {
  lavender: '#5B45A0', sky: '#2A69A3', amber: '#8A5E0E', teal: '#1B7469', rose: '#A83E70',
  peach: '#9E4D27', lime: '#56701A', periwinkle: '#4854BA', sage: '#3A7752',
}

export function cardBrand(a: { institution?: string | null; name: string; accountType: string; color: CategoryColor | 'sage' }): CardBrand {
  const chip = a.accountType === 'bank' || a.accountType === 'credit_card'
  const key = matchInstitution(a.institution) ?? matchInstitution(a.name)
  if (key) {
    const i = INSTITUTIONS[key]
    return { key, base: i.base, accent: i.accent, ink: i.ink, chip }
  }
  return { key: a.color, base: CARD_PALETTE[a.color], accent: '#FFFFFF', ink: 'light', chip }
}
