const dShort = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
const dLong = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
const mYear = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })

// Tanggal transaksi bertipe date ('YYYY-MM-DD'). Diparse sebagai tanggal kalender (UTC) agar tidak bergeser zona.
function asDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12))
}

export const formatDateShort = (iso: string) => dShort.format(asDate(iso))
export const formatDateLong = (iso: string) => dLong.format(asDate(iso))
export const formatMonthYear = (iso: string) => mYear.format(asDate(iso))

/** "Hari ini" dalam zona waktu household (default Asia/Jakarta), format YYYY-MM-DD. */
export function todayIn(timezone = 'Asia/Jakarta', now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
