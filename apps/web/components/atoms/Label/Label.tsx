import { cn } from '@/lib/cn'

export function Label({ className, ...rest }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('block text-label text-ink-muted', className)} {...rest} />
}
