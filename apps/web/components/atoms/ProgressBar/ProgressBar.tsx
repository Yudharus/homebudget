import { cn } from '@/lib/cn'

export type ProgressTone = 'ok' | 'warning' | 'over'
const fill: Record<ProgressTone, string> = { ok: 'bg-primary', warning: 'bg-warning', over: 'bg-danger' }

/** `okClass` mengganti warna isian saat status normal (mis. warna kategori). Warning/over selalu amber/merah. */
export function ProgressBar({ value, tone = 'ok', label, className, okClass }: { value: number; tone?: ProgressTone; label: string; className?: string; okClass?: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-bg-300', className)}>
      <div className={cn('h-full origin-left animate-grow-x rounded-full transition-[width] duration-(--duration-progress) ease-(--ease-out)', tone === 'ok' && okClass ? okClass : fill[tone])} style={{ width: `${pct}%` }} />
    </div>
  )
}
