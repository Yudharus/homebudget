import { cn } from '@/lib/cn'

export function initials(name: string) {
  return name.split(/[\s&]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={cn('inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-label text-primary-ink', className)}>
      {initials(name)}
    </span>
  )
}
