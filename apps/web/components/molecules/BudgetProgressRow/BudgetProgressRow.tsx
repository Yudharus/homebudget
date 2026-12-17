import { Badge } from '@/components/atoms/Badge'
import { Money } from '@/components/atoms/Money'
import { ProgressBar, type ProgressTone } from '@/components/atoms/ProgressBar'
import { formatRupiah } from '@homebudget/shared/rupiah'
import type { LucideIcon } from 'lucide-react'
import { IconTile } from '@/components/atoms/IconTile'

export function BudgetProgressRow({
  name,
  planned,
  actual,
  pct,
  status,
  funded = true,
  sub = false,
  icon,
  iconClass,
  barClass,
}: {
  name: string
  planned: number
  actual: number
  pct: number | null
  status: ProgressTone
  funded?: boolean
  sub?: boolean
  icon?: LucideIcon
  iconClass?: string
  /** Warna isian progress saat status normal. */
  barClass?: string
}) {
  const remaining = planned - actual
  const tone = status === 'over' ? 'danger' : status === 'warning' ? 'warning' : 'neutral'
  return (
    <div className={sub ? 'py-1.5' : 'flex gap-3 px-4 py-3'}>
      {!sub && icon && <IconTile icon={icon} colorClass={iconClass} tone={status === 'over' ? 'danger' : status === 'warning' ? 'warning' : 'neutral'} />}
      <div className={sub ? '' : 'min-w-0 flex-1 space-y-2'}>
      <div className="flex items-center justify-between gap-3">
        <span className={sub ? 'text-body-sm text-ink-muted' : 'text-body-strong text-ink'}>{name}</span>
        <div className="flex items-center gap-2">
          {!funded && <Badge tone="danger">Belum terdanai</Badge>}
          {pct !== null && !sub && <Badge tone={tone}>{Math.round(pct)}%</Badge>}
          {sub && <Money value={actual} className="text-body-sm" muted />}
        </div>
      </div>
      {!sub && (
        <>
          <ProgressBar value={pct ?? 0} tone={status} okClass={barClass} label={`${name}: ${pct === null ? 'tanpa anggaran' : `${Math.round(pct)}% terpakai`}`} />
          <div className="flex justify-between text-body-sm text-ink-muted">
            <span className="tabular">{formatRupiah(actual)} dari {formatRupiah(planned)}</span>
            <span className={remaining < 0 ? 'tabular text-danger' : 'tabular'}>
              {remaining < 0 ? `Lebih ${formatRupiah(-remaining)}` : `Sisa ${formatRupiah(remaining)}`}
            </span>
          </div>
        </>
      )}
      </div>
    </div>
  )
}
