import { cn } from '@/lib/cn'

export function Checkbox({ label, hint, className, ...rest }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3', className)}>
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-sm accent-[var(--primary)]" {...rest} />
      <span>
        <span className="block text-body text-ink">{label}</span>
        {hint && <span className="block text-caption text-ink-muted">{hint}</span>}
      </span>
    </label>
  )
}
