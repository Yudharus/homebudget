import { Banknote, CircleDashed, CreditCard, Landmark, LineChart, Wallet, type LucideIcon } from 'lucide-react'
import type { AccountType } from '@homebudget/shared/types'

export const accountIcons: Record<AccountType, LucideIcon> = {
  bank: Landmark,
  e_wallet: Wallet,
  cash: Banknote,
  credit_card: CreditCard,
  investment: LineChart,
  other: CircleDashed,
}

// Singkatan umum institusi di Indonesia. Logo asli hanya dipakai bila lisensinya jelas (lihat design system).
const KNOWN: Record<string, string> = {
  mandiri: 'MDR', jago: 'JGO', seabank: 'SEA', jenius: 'JNS', wise: 'WSE', gopay: 'GPY', shopeepay: 'SPY',
  permata: 'PMT', danamon: 'DMN', blu: 'BLU', allo: 'ALO', neo: 'NEO', livin: 'LVN', flip: 'FLP', bibit: 'BBT',
  ajaib: 'AJB', bareksa: 'BRK', ovo: 'OVO', dana: 'DANA', linkaja: 'LNK', 'bank jago': 'JGO', 'bank neo': 'NEO',
}

/**
 * Monogram institusi: "BCA" → "BCA", "Mandiri" → "MDR", "Bank Syariah Indonesia" → "BSI".
 * null bila tidak ada institusi (mis. uang tunai): tampilkan ikon jenis rekening saja.
 */
export function monogram(institution: string | null | undefined): string | null {
  const src = (institution ?? '').trim()
  if (!src) return null
  const known = KNOWN[src.toLowerCase()]
  if (known) return known
  if (/^[A-Z0-9]{2,4}$/.test(src)) return src
  const words = src.split(/\s+/)
  if (words.length > 1) return words.slice(0, 3).map((w) => w[0]).join('').toUpperCase()
  const w = words[0] ?? src
  return w.length <= 4 ? w.toUpperCase() : (w[0] + w.slice(1).replace(/[aeiou]/gi, '')).slice(0, 3).toUpperCase()
}
