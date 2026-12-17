import Link from 'next/link'
import { Avatar } from '@/components/atoms/Avatar'
import { formatMonthYear } from '@homebudget/shared/dates'
import { ThemeToggle } from '@/components/molecules/ThemeToggle'

/** TopBar mobile: nama household + periode berjalan + avatar ke Settings. */
export function TopBar({ hid, householdName, periodStart, userName }: { hid: string; householdName: string; periodStart?: string; userName: string }) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg-000/90 px-4 py-3 backdrop-blur md:hidden">
      <div className="min-w-0">
        <p className="truncate text-caption text-ink-muted">{householdName}</p>
        {periodStart && <p className="text-body-strong capitalize">{formatMonthYear(periodStart)}</p>}
      </div>
      <div className="flex items-center gap-1">
        <ThemeToggle className="size-10" />
        <Link href={`/h/${hid}/settings`} aria-label="Settings">
          <Avatar name={userName} />
        </Link>
      </div>
    </header>
  )
}
