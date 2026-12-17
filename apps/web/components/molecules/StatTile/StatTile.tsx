import { cn } from '@/lib/cn'

export function StatTile({ label, value, hint, className }: { label: string; value: React.ReactNode; hint?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-line bg-bg-100 p-4', className)}>
      <p className="overline-label">{label}</p>
      <div className="mt-1 text-h2 font-bold">{value}</div>
      {hint && <div className="mt-1 text-caption text-ink-muted">{hint}</div>}
    </div>
  )
}
