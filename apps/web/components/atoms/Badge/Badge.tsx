import { cn } from '@/lib/cn'

export type BadgeTone = 'neutral' | 'primary' | 'warning' | 'danger' | 'info'
const tones: Record<BadgeTone, string> = {
  neutral: 'bg-bg-300 text-ink-muted',
  primary: 'bg-primary-subtle text-primary-ink',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  info: 'bg-info-subtle text-info',
}

export function Badge({ tone = 'neutral', className, ...rest }: { tone?: BadgeTone } & React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('inline-flex h-6 items-center rounded-sm px-2 text-caption font-semibold tabular', tones[tone], className)} {...rest} />
}
