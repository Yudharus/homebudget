import { cn } from '@/lib/cn'

export function StatTile({ label, value, hint, icon, accentClass, className }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode; accentClass?: string; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-line bg-bg-100 p-4', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="overline-label">{label}</p>
        {icon && <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-[18px]', accentClass ?? 'bg-bg-300 text-ink-subtle')}>{icon}</span>}
      </div>
      <div className="mt-1 text-h2 font-bold">{value}</div>
      {hint && <div className="mt-1 text-caption text-ink-muted">{hint}</div>}
    </div>
  )
}
