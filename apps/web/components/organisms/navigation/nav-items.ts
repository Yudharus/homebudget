import {
  ArrowLeftRight, BarChart3, Boxes, CalendarClock, FileUp, FolderLock, Gauge, HeartPulse, History, Home,
  Landmark, LineChart, PiggyBank, Repeat, Settings, ShieldCheck, Tags, Target, TrendingUp, Wallet,
} from 'lucide-react'

export type NavItem = { href: string; label: string; icon: typeof Home; ready: boolean }
export type NavGroup = { title: string; items: NavItem[] }

/** Navigasi desktop: kelompok Manage Money / Protect / Grow. `ready: false` = fitur fase berikutnya (V2–V5). */
export function navGroups(hid: string): NavGroup[] {
  const h = (p: string) => `/h/${hid}${p}`
  return [
    {
      title: 'Manage Money',
      items: [
        { href: h(''), label: 'Home', icon: Home, ready: true },
        { href: h('/history'), label: 'History', icon: History, ready: true },
        { href: h('/accounts'), label: 'Accounts', icon: Wallet, ready: true },
        { href: h('/budgets'), label: 'Budgets', icon: PiggyBank, ready: true },
        { href: h('/categories'), label: 'Kategori', icon: Tags, ready: true },
        { href: h('/goals'), label: 'Financial Goals', icon: Target, ready: false },
        { href: h('/loans'), label: 'Loans', icon: Landmark, ready: false },
        { href: h('/import'), label: 'Import Statement', icon: FileUp, ready: false },
        { href: h('/bills'), label: 'Bill Reminder', icon: CalendarClock, ready: false },
        { href: h('/subscriptions'), label: 'Subscriptions', icon: Repeat, ready: false },
      ],
    },
    {
      title: 'Protect',
      items: [
        { href: h('/emergency-fund'), label: 'Emergency Fund', icon: ShieldCheck, ready: false },
        { href: h('/vault'), label: 'Document Vault', icon: FolderLock, ready: false },
        { href: h('/assets'), label: 'Assets', icon: Boxes, ready: false },
      ],
    },
    {
      title: 'Grow',
      items: [
        { href: h('/net-worth'), label: 'Net Worth', icon: TrendingUp, ready: false },
        { href: h('/health'), label: 'Financial Health', icon: HeartPulse, ready: false },
        { href: h('/forecast'), label: 'Cash Flow Forecast', icon: LineChart, ready: false },
        { href: h('/reports'), label: 'Reports', icon: BarChart3, ready: false },
      ],
    },
  ]
}

export const settingsItem = (hid: string): NavItem => ({ href: `/h/${hid}/settings`, label: 'Settings', icon: Settings, ready: true })
export const isActive = (pathname: string, href: string, exact: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`))
export { ArrowLeftRight, Gauge }
