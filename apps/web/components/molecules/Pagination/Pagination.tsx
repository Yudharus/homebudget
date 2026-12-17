import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Pagination({ page, hasNext, hrefFor }: { page: number; hasNext: boolean; hrefFor: (p: number) => string }) {
  const btn = 'inline-flex h-control-sm items-center gap-1 rounded-sm px-3 text-label text-ink-muted hover:bg-bg-300 hover:text-ink'
  return (
    <nav aria-label="Halaman" className="flex items-center justify-between">
      {page > 1 ? (
        <Link className={btn} href={hrefFor(page - 1)}><ChevronLeft aria-hidden size={16} /> Sebelumnya</Link>
      ) : <span />}
      <span className="text-caption text-ink-subtle">Halaman {page}</span>
      {hasNext ? (
        <Link className={cn(btn)} href={hrefFor(page + 1)}>Berikutnya <ChevronRight aria-hidden size={16} /></Link>
      ) : <span />}
    </nav>
  )
}
