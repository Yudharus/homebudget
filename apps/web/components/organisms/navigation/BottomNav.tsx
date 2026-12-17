'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { History, Home, LayoutGrid, Plus, Wallet } from 'lucide-react'
import { cn } from '@/lib/cn'
import { isActive } from './nav-items'
import { accentClass, type Accent } from '@/lib/category-colors'

/** Mobile: Home, History, (+) Add, Accounts, More. */
export function BottomNav({ hid }: { hid: string }) {
  const pathname = usePathname()
  const base = `/h/${hid}`
  const items = [
    { href: base, label: 'Home', icon: Home, exact: true, accent: 'sage' as Accent },
    { href: `${base}/history`, label: 'History', icon: History, accent: 'sky' as Accent },
    { href: `${base}/accounts`, label: 'Accounts', icon: Wallet, accent: 'lavender' as Accent },
    { href: `${base}/more`, label: 'More', icon: LayoutGrid, accent: 'peach' as Accent },
  ]
  const link = (it: (typeof items)[number]) => {
    const active = isActive(pathname, it.href, Boolean(it.exact)) ||
      (it.label === 'More' && ['/budgets', '/categories', '/settings'].some((p) => pathname.startsWith(`${base}${p}`)))
    const Icon = it.icon
    return (
      <Link key={it.href} href={it.href} aria-current={active ? 'page' : undefined}
        className={cn('flex flex-1 flex-col items-center gap-0.5 text-caption', active ? 'text-ink' : 'text-ink-muted')}>
        <span className={cn('flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-(--duration-base)', active && accentClass(it.accent).tile)}>
          <Icon aria-hidden size={22} strokeWidth={1.75} />
        </span>
        {it.label}
      </Link>
    )
  }
  return (
    <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-30 border-t border-glass-border surface-nav pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="mx-auto flex h-bottom-nav max-w-lg items-center px-2">
        {items.slice(0, 2).map(link)}
        <div className="flex flex-1 justify-center">
          <Link href={`${base}/add`} scroll={false} aria-label="Tambah transaksi"
            className="-mt-6 flex size-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-2 transition-[background-color,transform] duration-(--duration-fast) hover:bg-primary-hover active:scale-95">
            <Plus aria-hidden size={26} strokeWidth={2} />
          </Link>
        </div>
        {items.slice(2).map(link)}
      </div>
    </nav>
  )
}
