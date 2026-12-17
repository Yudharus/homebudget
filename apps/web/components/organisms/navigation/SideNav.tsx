'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Logo } from '@/components/atoms/Logo'
import { Badge } from '@/components/atoms/Badge'
import { buttonClass } from '@/components/atoms/Button'
import { cn } from '@/lib/cn'
import { accentClass } from '@/lib/category-colors'
import { isActive, navGroups, settingsItem, type NavItem } from './nav-items'
import { ThemeToggle } from '@/components/molecules/ThemeToggle'

function Item({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon
  const cls = cn(
    'flex h-10 items-center gap-3 rounded-md px-2 text-body-sm transition-colors',
    active ? 'bg-bg-300 text-ink font-semibold' : item.ready ? 'text-ink-muted hover:bg-bg-300 hover:text-ink' : 'text-ink-subtle',
  )
  if (!item.ready) {
    return (
      <span className={cls} aria-disabled title="Fitur ini dibangun di fase berikutnya">
        <span className="flex size-7 shrink-0 items-center justify-center"><Icon aria-hidden size={18} strokeWidth={1.75} className={cn(accentClass(item.accent).text, 'opacity-50')} /></span>
        <span className="flex-1 truncate">{item.label}</span>
        <Badge className="h-5 px-1.5 text-[10px]">Segera</Badge>
      </span>
    )
  }
  return (
    <Link href={item.href} className={cls} aria-current={active ? 'page' : undefined}>
      <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-sm', active ? accentClass(item.accent).tile : accentClass(item.accent).text)}>
        <Icon aria-hidden size={18} strokeWidth={1.75} />
      </span>
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

export function SideNav({ hid, householdName }: { hid: string; householdName: string }) {
  const pathname = usePathname()
  const groups = navGroups(hid)
  const settings = settingsItem(hid)
  return (
    <nav aria-label="Navigasi utama" className="flex h-full flex-col gap-4 overflow-y-auto px-3 py-5 [&>*]:shrink-0">
      <div className="px-2">
        <Logo />
        <p className="mt-1 truncate text-caption text-ink-muted">{householdName}</p>
      </div>
      <Link href={`/h/${hid}/add`} scroll={false} className={buttonClass('primary', 'md', true)}>
        <Plus aria-hidden size={20} strokeWidth={1.75} /> Tambah transaksi
      </Link>
      {groups.map((g) => (
        <div key={g.title} className="space-y-0.5">
          <p className="overline-label px-3 pb-1">{g.title}</p>
          {g.items.map((it) => (
            <Item key={it.href} item={it} active={isActive(pathname, it.href, it.href === `/h/${hid}`)} />
          ))}
        </div>
      ))}
      <div className="mt-auto flex items-center gap-1 border-t border-line pt-3">
        <div className="min-w-0 flex-1"><Item item={settings} active={isActive(pathname, settings.href, false)} /></div>
        <ThemeToggle className="size-10" />
      </div>
    </nav>
  )
}
