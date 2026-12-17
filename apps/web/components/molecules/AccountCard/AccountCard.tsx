import type { LucideIcon } from 'lucide-react'
import { formatRupiah } from '@homebudget/shared/rupiah'
import type { CardBrand } from '@/lib/institution-brands'
import { cn } from '@/lib/cn'

/**
 * Rekening sebagai kartu (rasio kartu ATM 1,586:1) dengan warna khas institusi.
 * Tanpa logo/desain kartu asli: identitas lewat warna + monogram teks.
 */
export function AccountCard({ name, institution, typeLabel, typeIcon: TypeIcon, mono, balance, brand, inactive = false, className }: {
  name: string
  institution?: string | null
  typeLabel: string
  typeIcon: LucideIcon
  mono: string | null
  balance: number
  brand: CardBrand
  inactive?: boolean
  className?: string
}) {
  const light = brand.ink === 'light'
  const ink = light ? '#FFFFFF' : '#14181F'
  const shade = light ? `color-mix(in srgb, ${brand.base} 74%, #000)` : `color-mix(in srgb, ${brand.base} 84%, #fff)`
  return (
    <div
      className={cn(
        'relative isolate flex aspect-[1.586] w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl p-4 shadow-1 transition-[transform,box-shadow] duration-200 sm:p-5',
        inactive && 'opacity-60 grayscale',
        className,
      )}
      style={{ background: `linear-gradient(135deg, ${brand.base} 0%, ${shade} 100%)`, color: ink }}
    >
      {/* Ornamen dekoratif */}
      <span aria-hidden className="pointer-events-none absolute -top-1/3 -right-1/4 -z-10 aspect-square w-3/4 rounded-full" style={{ background: brand.accent, opacity: light ? 0.18 : 0.35 }} />
      <span aria-hidden className="pointer-events-none absolute -bottom-1/2 left-1/3 -z-10 aspect-square w-2/3 rounded-full" style={{ background: brand.accent, opacity: light ? 0.12 : 0.25 }} />
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background: 'linear-gradient(115deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 42%)' }} />

      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-label font-bold tracking-[0.08em]"
          style={{ background: `color-mix(in srgb, ${ink} 16%, transparent)` }}>
          {mono ?? <TypeIcon aria-hidden size={18} strokeWidth={1.75} />}
        </span>
        <span className="inline-flex items-center gap-1.5 text-caption font-semibold" style={{ opacity: 0.85 }}>
          <TypeIcon aria-hidden size={14} strokeWidth={1.75} />
          {inactive ? `${typeLabel} · Nonaktif` : typeLabel}
        </span>
      </div>

      {brand.chip ? (
        <span aria-hidden className="relative h-7 w-10 overflow-hidden rounded-md"
          style={{ background: 'linear-gradient(135deg, #F1E3B3 0%, #CDB57A 55%, #E8D49B 100%)', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.15)' }}>
          <span className="absolute inset-x-0 top-1/2 h-px bg-black/20" />
          <span className="absolute inset-y-0 left-1/3 w-px bg-black/20" />
          <span className="absolute inset-y-0 right-1/3 w-px bg-black/20" />
        </span>
      ) : <span aria-hidden className="h-7" />}

      <div className="min-w-0">
        <p className="truncate text-body-strong">{name}</p>
        {institution && institution !== name && <p className="truncate text-caption" style={{ opacity: 0.8 }}>{institution}</p>}
        <p className="mt-0.5 truncate text-h2 font-bold tabular">{formatRupiah(balance)}</p>
      </div>
    </div>
  )
}
