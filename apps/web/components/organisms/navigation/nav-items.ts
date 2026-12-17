import {
  ArrowLeftRight, BarChart3, Boxes, CalendarClock, FileUp, FolderLock, Gauge, HeartPulse, History, Home,
  Landmark, LineChart, PiggyBank, Repeat, Settings, ShieldCheck, Tags, Target, TrendingUp, Wallet,
} from 'lucide-react'
import type { Accent } from '@/lib/category-colors'

export type NavItem = { href: string; label: string; icon: typeof Home; ready: boolean; accent: Accent }
export type NavGroup = { title: string; items: NavItem[] }

/** Navigasi desktop: kelompok Manage Money / Protect / Grow. `ready: false` = fitur fase berikutnya (V2–V5). */
export function navGroups(hid: string): NavGroup[] {
  const h = (p: string) => `/h/${hid}${p}`
  return [
    {
      title: 'Manage Money',
      items: [
        { href: h(''), label: 'Home', icon: Home, ready: true, accent: 'sage' },
        { href: h('/history'), label: 'History', icon: History, ready: true, accent: 'sky' },
        { href: h('/accounts'), label: 'Accounts', icon: Wallet, ready: true, accent: 'lavender' },
        { href: h('/budgets'), label: 'Budgets', icon: PiggyBank, ready: true, accent: 'amber' },
        { href: h('/categories'), label: 'Kategori', icon: Tags, ready: true, accent: 'peach' },
        { href: h('/goals'), label: 'Financial Goals', icon: Target, ready: false, accent: 'teal' },
        { href: h('/loans'), label: 'Loans', icon: Landmark, ready: false, accent: 'periwinkle' },
        { href: h('/import'), label: 'Import Statement', icon: FileUp, ready: false, accent: 'sky' },
        { href: h('/bills'), label: 'Bill Reminder', icon: CalendarClock, ready: false, accent: 'rose' },
        { href: h('/subscriptions'), label: 'Subscriptions', icon: Repeat, ready: false, accent: 'lime' },
      ],
    },
    {
      title: 'Protect',
      items: [
        { href: h('/emergency-fund'), label: 'Emergency Fund', icon: ShieldCheck, ready: false, accent: 'teal' },
        { href: h('/vault'), label: 'Document Vault', icon: FolderLock, ready: false, accent: 'lavender' },
        { href: h('/assets'), label: 'Assets', icon: Boxes, ready: false, accent: 'amber' },
      ],
    },
    {
      title: 'Grow',
      items: [
        { href: h('/net-worth'), label: 'Net Worth', icon: TrendingUp, ready: false, accent: 'lime' },
        { href: h('/health'), label: 'Financial Health', icon: HeartPulse, ready: false, accent: 'rose' },
        { href: h('/forecast'), label: 'Cash Flow Forecast', icon: LineChart, ready: false, accent: 'sky' },
        { href: h('/reports'), label: 'Reports', icon: BarChart3, ready: false, accent: 'periwinkle' },
      ],
    },
  ]
}

export const settingsItem = (hid: string): NavItem => ({ href: `/h/${hid}/settings`, label: 'Settings', icon: Settings, ready: true, accent: 'sage' })
export const isActive = (pathname: string, href: string, exact: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`))
export { ArrowLeftRight, Gauge }
