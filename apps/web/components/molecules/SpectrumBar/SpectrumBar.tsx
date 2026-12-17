import { formatRupiah } from '@homebudget/shared/rupiah'
import { cn } from '@/lib/cn'

/**
 * Batang bertumpuk berwarna (porsi tiap kategori) + legenda berlabel.
 * `total` diambil dari view (mis. v_period_summary.total_planned); lebar hanya rasio tampilan.
 */
export function SpectrumBar({ label, segments, total, max = 6 }: {
  label: string
  segments: { key: string; label: string; value: number; className: string }[]
  total: number
  max?: number
}) {
  const items = segments.filter((s) => s.value > 0).sort((a, b) => b.value - a.value)
  if (!items.length || total <= 0) return null
  return (
    <div className="space-y-2">
      <div role="img" aria-label={`${label}: ${items.map((s) => `${s.label} ${formatRupiah(s.value)}`).join(', ')}`}
        className="flex h-2.5 w-full origin-left animate-grow-x gap-0.5 overflow-hidden rounded-full bg-bg-300">
        {items.map((s) => <span key={s.key} className={cn('h-full first:rounded-l-full last:rounded-r-full', s.className)} style={{ width: `${(100 * s.value) / total}%` }} />)}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
        {items.slice(0, max).map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span aria-hidden className={cn('size-2 rounded-full', s.className)} />
            {s.label}
          </li>
        ))}
        {items.length > max && <li>+{items.length - max} lainnya</li>}
      </ul>
    </div>
  )
}
