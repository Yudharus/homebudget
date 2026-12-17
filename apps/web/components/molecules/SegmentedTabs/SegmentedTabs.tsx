'use client'
import { cn } from '@/lib/cn'

export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; activeClass?: string; icon?: React.ReactNode }[]
  label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-md bg-bg-200 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 rounded-sm text-label transition-colors',
            value === o.value ? (o.activeClass ?? 'bg-primary-subtle text-primary-ink') : 'text-ink-muted hover:text-ink',
            'inline-flex items-center justify-center gap-1.5 [&_svg]:size-4',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}
