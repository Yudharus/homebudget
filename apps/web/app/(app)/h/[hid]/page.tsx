import Link from 'next/link'
import { ArrowDownLeft, ArrowUpRight, CalendarRange, CircleDashed, PiggyBank, ReceiptText, Wallet } from 'lucide-react'
import { categoryIconKey } from '@/lib/category-icons'
import { formatDateLong } from '@homebudget/shared/dates'
import type { BudgetVsActual } from '@homebudget/shared/types'
import { ButtonLink } from '@/components/atoms/Button'
import { Money } from '@/components/atoms/Money'
import { EmptyState } from '@/components/molecules/EmptyState'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { AccountCarousel } from '@/components/organisms/accounts/AccountCarousel'
import { BudgetList } from '@/components/organisms/budgets/BudgetList'
import { TransactionList } from '@/components/organisms/transactions/TransactionList'
import { getAccounts, getCategories, getCurrentPeriod, getTotals } from '@/lib/data'
import { listTransactions } from '@/lib/transactions'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Home' }

export default async function HomePage({ params }: { params: Promise<{ hid: string }> }) {
  const { hid } = await params
  const supabase = await createClient()
  const period = await getCurrentPeriod(hid)
  const [accounts, totals, recent, { data: budget }, categories] = await Promise.all([
    getAccounts(hid),
    getTotals(hid),
    listTransactions(hid, { pageSize: 8 }),
    supabase.from('v_budget_vs_actual').select('*').eq('budget_period_id', period.budget_period_id),
    getCategories(hid),
  ])
  const icons = Object.fromEntries(categories.map((c) => [c.id, categoryIconKey(c)]))
  const active = accounts.filter((a) => a.is_active)
  const all = `text-label text-primary-ink hover:underline`

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-line bg-bg-100 p-5 md:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="overline-label">Total saldo rekening</p>
          <span aria-hidden className="inline-flex size-10 items-center justify-center rounded-md bg-primary-subtle text-primary-ink"><Wallet size={20} strokeWidth={1.75} /></span>
        </div>
        <Money value={totals.totalBalance} direction={totals.totalBalance < 0 ? 'auto' : 'neutral'} className="mt-1 block text-display md:text-display-xl" />
        <div className="mt-4 grid gap-2 text-body-sm text-ink-muted sm:flex sm:flex-wrap sm:gap-x-6">
          <span className="flex items-center gap-2"><ArrowDownLeft aria-hidden size={16} className="text-income" /> Pemasukan periode <Money value={period.total_income} direction="income" className="text-body-strong" /></span>
          <span className="flex items-center gap-2"><ArrowUpRight aria-hidden size={16} className="text-expense" /> Pengeluaran <Money value={period.total_spent} direction="expense" className="text-body-strong" /></span>
          <span className="flex items-center gap-2"><CircleDashed aria-hidden size={16} /> Belum dialokasikan <Money value={period.unallocated} direction={Number(period.unallocated) < 0 ? 'auto' : 'neutral'} className="text-body-strong" /></span>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-caption text-ink-subtle"><CalendarRange aria-hidden size={14} />
          Periode {formatDateLong(period.start_date)} – {formatDateLong(period.end_date)} · {totals.activeAccounts} rekening aktif
        </p>
      </section>

      <section className="space-y-3">
        <SectionHeader icon={<Wallet />} title="Rekening" action={<Link href={`/h/${hid}/accounts`} className={all}>Semua</Link>} />
        {active.length ? (
          <AccountCarousel hid={hid} accounts={active.slice(0, 8)} />
        ) : (
          <EmptyState icon={<Wallet size={28} />} title="Belum ada rekening" action={<ButtonLink href={`/h/${hid}/accounts`} size="sm">Tambah rekening</ButtonLink>}>
            Tambahkan rekening bank, dompet digital, atau uang tunai beserta saldo awalnya.
          </EmptyState>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-3">
          <SectionHeader icon={<PiggyBank />} title="Anggaran" action={<Link href={`/h/${hid}/budgets`} className={all}>Semua</Link>} />
          {budget?.length ? (
            <BudgetList rows={budget as BudgetVsActual[]} limit={5} icons={icons} />
          ) : (
            <EmptyState icon={<PiggyBank size={28} />} title="Anggaran belum dialokasikan" action={<ButtonLink href={`/h/${hid}/budgets`} size="sm" variant="secondary">Atur anggaran</ButtonLink>}>
              Buat aturan alokasi (persentase, nominal tetap, atau sisa dana), lalu hitung alokasi dari pemasukan periode ini.
            </EmptyState>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader icon={<ReceiptText />} title="Transaksi terbaru" action={<Link href={`/h/${hid}/history`} className={all}>Riwayat</Link>} />
          {recent.rows.length ? (
            <TransactionList householdId={hid} transactions={recent.rows} grouped={false} />
          ) : (
            <EmptyState icon={<ReceiptText size={28} />} title="Belum ada transaksi"
              action={active.length ? <ButtonLink href={`/h/${hid}/add`} scroll={false} size="sm">Tambah transaksi</ButtonLink> : undefined}>
              Catat pemasukan pertama Anda, misalnya gaji bulan ini.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  )
}
