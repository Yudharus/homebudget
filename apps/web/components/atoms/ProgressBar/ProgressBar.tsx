import { cn } from '@/lib/cn'

export type ProgressTone = 'ok' | 'warning' | 'over'
const fill: Record<ProgressTone, string> = { ok: 'bg-primary', warning: 'bg-warning', over: 'bg-danger' }

export function ProgressBar({ value, tone = 'ok', label, className }: { value: number; tone?: ProgressTone; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-bg-300', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-300', fill[tone])} style={{ width: `${pct}%` }} />
    </div>
  )
}
