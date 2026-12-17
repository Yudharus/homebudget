import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarRange, Layers, ListFilter, Lock, RotateCcw, SlidersHorizontal, Tags, Wallet } from 'lucide-react'
import type { AccountType } from '@homebudget/shared/types'
import { Button, ButtonLink } from '@/components/atoms/Button'
import { Checkbox } from '@/components/atoms/Checkbox'
import { Dropdown, type DropdownOption } from '@/components/molecules/Dropdown'
import { accountIcons } from '@/lib/account-icons'
import { CATEGORY_ICONS, iconEl } from '@/lib/category-icons'
import { colorClass, type CategoryColor } from '@/lib/category-colors'

type Opt = { id: string; name: string }
const i = (C: typeof Wallet) => <C strokeWidth={1.75} />

/** Filter riwayat via query string (GET), sehingga tautan filter bisa dibagikan dan tombol back berfungsi. */
export function HistoryFilters({ basePath, periods, accounts, categories, values }: {
  basePath: string
  periods: (Opt & { closed: boolean })[]
  accounts: (Opt & { type: AccountType })[]
  categories: { id: string; name: string; icon: string; color: CategoryColor; children: (Opt & { icon: string; color: CategoryColor })[] }[]
  values: { period?: string; account?: string; category?: string; type?: string; voided?: boolean }
}) {
  const periodOpts: DropdownOption[] = [{ value: '', label: 'Semua periode', icon: i(Layers) },
    ...periods.map((p) => ({ value: p.id, label: p.name, icon: i(p.closed ? Lock : CalendarRange), meta: p.closed ? 'Tutup' : undefined }))]
  const accountOpts: DropdownOption[] = [{ value: '', label: 'Semua rekening', icon: i(Layers) },
    ...accounts.map((a) => ({ value: a.id, label: a.name, icon: iconEl(accountIcons[a.type]) }))]
  const categoryOpts: DropdownOption[] = [{ value: '', label: 'Semua kategori', icon: i(Tags) },
    ...categories.flatMap((g) => [
      { value: g.id, label: g.name, icon: iconEl(CATEGORY_ICONS[g.icon], colorClass[g.color].text), meta: g.children.length ? 'termasuk sub' : undefined },
      ...g.children.map((c) => ({ value: c.id, label: c.name, icon: iconEl(CATEGORY_ICONS[c.icon], colorClass[c.color].text), keywords: g.name, indent: true })),
    ])]
  const typeOpts: DropdownOption[] = [
    { value: '', label: 'Semua jenis', icon: i(Layers) },
    { value: 'expense', label: 'Pengeluaran', icon: i(ArrowUpRight) },
    { value: 'income', label: 'Pemasukan', icon: i(ArrowDownLeft) },
    { value: 'transfer', label: 'Transfer', icon: i(ArrowLeftRight) },
    { value: 'refund', label: 'Refund', icon: i(RotateCcw) },
    { value: 'adjustment', label: 'Penyesuaian', icon: i(SlidersHorizontal) },
  ]
  const lbl = 'mb-1 block text-label text-ink-muted'
  return (
    <form method="get" action={basePath} className="grid gap-3 rounded-lg border border-line bg-bg-100 p-4 sm:grid-cols-2 xl:grid-cols-4">
      <div><span className={lbl}>Periode</span><Dropdown name="period" label="Periode" options={periodOpts} defaultValue={values.period ?? ''} /></div>
      <div><span className={lbl}>Rekening</span><Dropdown name="account" label="Rekening" options={accountOpts} defaultValue={values.account ?? ''} searchPlaceholder="Cari rekening" /></div>
      <div><span className={lbl}>Kategori</span><Dropdown name="category" label="Kategori" options={categoryOpts} defaultValue={values.category ?? ''} searchPlaceholder="Cari kategori" /></div>
      <div><span className={lbl}>Jenis</span><Dropdown name="type" label="Jenis transaksi" options={typeOpts} defaultValue={values.type ?? ''} /></div>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 xl:col-span-4">
        <Checkbox name="voided" label="Tampilkan yang dibatalkan" defaultChecked={values.voided} />
        <div className="flex gap-2">
          <Button type="submit" variant="secondary" size="sm"><ListFilter aria-hidden size={16} /> Terapkan</Button>
          <ButtonLink href={basePath} variant="ghost" size="sm">Reset</ButtonLink>
        </div>
      </div>
    </form>
  )
}
