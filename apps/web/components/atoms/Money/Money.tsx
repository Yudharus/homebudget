import { formatRupiah, formatSigned, type MoneyDirection } from '@homebudget/shared/rupiah'
import { cn } from '@/lib/cn'

const tone: Record<MoneyDirection, string> = { income: 'text-income', expense: 'text-expense', neutral: 'text-ink' }

/**
 * Nominal Rupiah. Arah uang tidak pernah hanya warna: income selalu "+", expense selalu "−".
 * `direction="auto"` memakai tanda dari nilai (positif = income, negatif = expense).
 */
export function Money({
  value,
  direction = 'neutral',
  className,
  muted = false,
}: {
  value: number | string | null | undefined
  direction?: MoneyDirection | 'auto'
  className?: string
  muted?: boolean
}) {
  if (value === null || value === undefined) return <span className={cn('tabular text-ink-subtle', className)}>—</span>
  const n = Number(value)
  const dir: MoneyDirection = direction === 'auto' ? (n > 0 ? 'income' : n < 0 ? 'expense' : 'neutral') : direction
  const text = dir === 'neutral' ? formatRupiah(n) : formatSigned(n, dir)
  return <span className={cn('tabular whitespace-nowrap', muted ? 'text-ink-muted' : tone[dir], className)}>{text}</span>
}
