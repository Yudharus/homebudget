import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { Money } from '@/components/atoms/Money'
import { cn } from '@/lib/cn'

export type RowDirection = 'income' | 'expense' | 'transfer' | 'adjustment'

/** Baris transaksi. Tidak tahu domain database: menerima data yang sudah dipetakan. */
export function TransactionRow({
  title,
  meta,
  amount,
  direction,
  voided = false,
  trailing,
  icon,
  iconClass,
}: {
  title: string
  meta: string
  amount: number
  direction: RowDirection
  voided?: boolean
  trailing?: React.ReactNode
  /** Ikon kategori. Tanpa ini dipakai ikon arah. Arah tetap terbaca dari warna latar dan tanda +/−. */
  icon?: LucideIcon
  /** Kelas warna ubin ikon (warna kategori). Default: warna arah uang. */
  iconClass?: string
}) {
  const Icon = icon ?? (direction === 'income' ? ArrowDownLeft : direction === 'expense' ? ArrowUpRight : direction === 'transfer' ? ArrowLeftRight : SlidersHorizontal)
  const icBg = direction === 'income' ? 'bg-primary-subtle text-income' : direction === 'expense' ? 'bg-expense-subtle text-expense' : 'bg-bg-300 text-ink-muted'
  const moneyDir = direction === 'income' ? 'income' : direction === 'expense' ? 'expense' : direction === 'adjustment' ? 'auto' : 'neutral'
  return (
    <div className={cn('flex items-center gap-3 px-4 py-3', voided && 'opacity-60')}>
      <span className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-md', iconClass ?? icBg)}>
        <Icon aria-hidden size={20} strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-body-strong text-ink', voided && 'line-through')}>{title}</p>
        <p className="truncate text-body-sm text-ink-muted">{meta}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Money value={amount} direction={moneyDir} className={cn('text-body-strong', voided && 'line-through')} muted={voided} />
        {trailing}
      </div>
    </div>
  )
}
