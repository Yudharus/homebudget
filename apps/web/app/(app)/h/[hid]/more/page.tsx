import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Badge } from '@/components/atoms/Badge'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { navGroups, settingsItem } from '@/components/organisms/navigation/nav-items'
import { accentClass } from '@/lib/category-colors'

export const metadata = { title: 'More' }

const MOBILE_PRIMARY = ['Home', 'History', 'Accounts']

/** Menu More (mobile): semua modul di luar bottom nav. */
export default async function MorePage({ params }: { params: Promise<{ hid: string }> }) {
  const { hid } = await params
  const groups = navGroups(hid).map((g) => ({ ...g, items: g.items.filter((i) => !MOBILE_PRIMARY.includes(i.label)) }))
  groups.push({ title: 'Akun', items: [settingsItem(hid)] })
  return (
    <div className="space-y-6">
      <SectionHeader as="h1" title="More" />
      {groups.map((g) => (
        <section key={g.title} className="space-y-2">
          <p className="overline-label px-1">{g.title}</p>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-bg-100">
            {g.items.map((it) => {
              const Icon = it.icon
              const inner = (
                <>
                  <span aria-hidden className={`flex size-9 shrink-0 items-center justify-center rounded-md ${accentClass(it.accent).tile} ${it.ready ? '' : 'opacity-50'}`}><Icon size={18} strokeWidth={1.75} /></span>
                  <span className={`flex-1 ${it.ready ? 'text-ink' : 'text-ink-subtle'}`}>{it.label}</span>
                  {it.ready ? <ChevronRight aria-hidden size={18} className="text-ink-subtle" /> : <Badge>Segera</Badge>}
                </>
              )
              return (
                <li key={it.href}>
                  {it.ready ? (
                    <Link href={it.href} className="flex h-16 items-center gap-3 px-4 hover:bg-bg-300">{inner}</Link>
                  ) : (
                    <div className="flex h-16 items-center gap-3 px-4" aria-disabled>{inner}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
