import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export type IconTone = 'neutral' | 'income' | 'expense' | 'primary' | 'warning' | 'danger' | 'info'
const tones: Record<IconTone, string> = {
  neutral: 'bg-bg-300 text-ink-muted',
  income: 'bg-primary-subtle text-income',
  expense: 'bg-expense-subtle text-expense',
  primary: 'bg-primary-subtle text-primary-ink',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  info: 'bg-info-subtle text-info',
}
const sizes = { sm: 'size-7 rounded-sm [&_svg]:size-4', md: 'size-10 rounded-md [&_svg]:size-5', lg: 'size-12 rounded-lg [&_svg]:size-6' }

/** Ikon di dalam ubin berwarna lembut. Ikon dekoratif: makna selalu disertai teks di sebelahnya. */
/** `colorClass` (mis. dari palet kategori) menggantikan `tone` bila diberikan. */
export function IconTile({ icon: Icon, tone = 'neutral', colorClass, size = 'md', className }: { icon: LucideIcon; tone?: IconTone; colorClass?: string; size?: keyof typeof sizes; className?: string }) {
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 items-center justify-center', colorClass ?? tones[tone], sizes[size], className)}>
      <Icon strokeWidth={1.75} />
    </span>
  )
}
