// Format Rupiah tanpa desimal, mengikuti Intl id-ID. Hanya untuk tampilan:
// penjumlahan uang dilakukan di Postgres, bukan di JavaScript.
const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0, minimumFractionDigits: 0 })

export type MoneyDirection = 'income' | 'expense' | 'neutral'

/** 1250000 → "Rp1.250.000"; -5000 → "−Rp5.000" (tanda minus tipografis). */
export function formatRupiah(value: number | string | null | undefined, opts: { sign?: boolean } = {}): string {
  if (value === null || value === undefined || value === '') return '—'
  const n = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(n)) return '—'
  const abs = idr.format(Math.round(Math.abs(n)))
  if (n < 0) return `−Rp${abs}`
  if (opts.sign && n > 0) return `+Rp${abs}`
  return `Rp${abs}`
}

/** Teks bertanda untuk nominal yang arahnya diketahui (selalu tampil + atau −). */
export function formatSigned(value: number | string, direction: MoneyDirection): string {
  const n = Math.abs(typeof value === 'string' ? Number(value) : value)
  if (direction === 'income') return `+Rp${idr.format(Math.round(n))}`
  if (direction === 'expense') return `−Rp${idr.format(Math.round(n))}`
  return formatRupiah(n)
}

/** "1.250.000" / "Rp 1.250.000" / "1250000" → 1250000. Mengembalikan null jika tidak valid. */
export function parseRupiah(input: string | null | undefined): number | null {
  if (!input) return null
  const cleaned = input.replace(/rp/gi, '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

/** Pemisah ribuan saat mengetik di AmountField: "1250000" → "1.250.000". */
export function groupDigits(input: string): string {
  const digits = input.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  return digits ? idr.format(Number(digits)) : ''
}

/** Ringkas untuk sumbu grafik: 12500000 → "12,5 jt", 850000 → "850 rb". */
export function formatRupiahShort(value: number): string {
  const n = Math.abs(value)
  const sign = value < 0 ? '−' : ''
  const f = (x: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(x)
  if (n >= 1e9) return `${sign}${f(n / 1e9)} M`
  if (n >= 1e6) return `${sign}${f(n / 1e6)} jt`
  if (n >= 1e3) return `${sign}${f(n / 1e3)} rb`
  return `${sign}${f(n)}`
}
