import { cn } from '@/lib/cn'

/** Wordmark sementara (belum ada logo resmi). Tanda: kotak sage dengan aksen spektrum. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-h3 font-bold text-ink', className)}>
      <span aria-hidden className="grid size-5 grid-cols-2 gap-px overflow-hidden rounded-[6px]">
        <span className="bg-primary" />
        <span className="bg-cat-sky" />
        <span className="bg-cat-peach" />
        <span className="bg-cat-lavender" />
      </span>
      Kas Serumah
    </span>
  )
}
