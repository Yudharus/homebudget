import { cn } from '@/lib/cn'

export function EmptyState({ icon, title, children, action, className, iconClass = 'bg-bg-300 text-ink-subtle' }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string; iconClass?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-lg border border-dashed border-line px-6 py-10 text-center', className)}>
      {icon && <div aria-hidden className={cn('flex size-14 items-center justify-center rounded-full', iconClass)}>{icon}</div>}
      <p className="text-h3 text-ink">{title}</p>
      {children && <div className="max-w-sm text-body-sm text-ink-muted">{children}</div>}
      {action}
    </div>
  )
}
