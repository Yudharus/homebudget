import { cn } from '@/lib/cn'

/** Wordmark sementara: belum ada logo resmi (lihat design system). */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-h3 font-bold text-ink', className)}>
      <span aria-hidden className="size-5 rounded-[6px] bg-primary" />
      HomeBudget
    </span>
  )
}
