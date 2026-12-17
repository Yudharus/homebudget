import type { LucideIcon } from 'lucide-react'
import { Money } from '@/components/atoms/Money'
import { cn } from '@/lib/cn'

/** Kartu rekening: monogram institusi, ikon jenis, nama, saldo. */
export function AccountChip({ name, typeIcon: TypeIcon, typeLabel, mono, tileClass = 'bg-primary-subtle text-primary-ink', institution, balance, inactive = false, className }: {
  name: string
  typeIcon: LucideIcon
  typeLabel: string
  mono: string | null
  /** Kelas warna ubin monogram. */
  tileClass?: string
  institution?: string | null
  balance: number
  inactive?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-bg-100 p-4 transition-colors', inactive && 'opacity-60', className)}>
      <div className="flex items-start justify-between gap-2">
        <span aria-hidden className={cn('inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-label font-bold tracking-wide', tileClass)}>
          {mono ?? <TypeIcon size={18} strokeWidth={1.75} />}
        </span>
        <span className="inline-flex items-center gap-1.5 text-caption text-ink-subtle">
          <TypeIcon aria-hidden size={14} strokeWidth={1.75} />
          {typeLabel}
        </span>
      </div>
      <div className="min-w-0">
        <p className="truncate text-body-strong text-ink">{name}</p>
        {institution && institution !== name && <p className="truncate text-caption text-ink-muted">{institution}</p>}
        <Money value={balance} direction={balance < 0 ? 'auto' : 'neutral'} className="mt-1 block text-h3" />
      </div>
    </div>
  )
}
