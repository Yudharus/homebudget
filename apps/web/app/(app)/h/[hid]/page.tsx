import Link from 'next/link'
import { ArrowDownLeft, ArrowUpRight, CalendarRange, CircleDashed, PiggyBank, ReceiptText, Wallet } from 'lucide-react'
import { categoryStyleMap, colorClass } from '@/lib/category-colors'
import { SpectrumBar } from '@/components/molecules/SpectrumBar'
import { CashflowTrendChart } from '@/components/organisms/insights/CashflowTrendChart'
import { TrendingUp } from 'lucide-react'
import { formatMonthYear } from '@homebudget/shared/dates'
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
  const [accounts, totals, recent, { data: budget }, categories, { data: trend }] = await Promise.all([
    getAccounts(hid),
    getTotals(hid),
    listTransactions(hid, { pageSize: 8 }),
    supabase.from('v_budget_vs_actual').select('*').eq('budget_period_id', period.budget_period_id),
    getCategories(hid),
    supabase.from('v_period_summary').select('name, start_date, total_income, total_spent').eq('household_id', hid)
      .lte('start_date', period.start_date).order('start_date', { ascending: false }).limit(6),
  ])
  const trendData = (trend ?? []).slice().reverse().map((p) => ({
    label: formatMonthYear(p.start_date).replace(/ \d{4}$/, '').slice(0, 3),
    income: Number(p.total_income), spent: Number(p.total_spent), net: Number(p.total_income) - Number(p.total_spent),
  }))
  const styles = categoryStyleMap(categories)
  const active = accounts.filter((a) => a.is_active)
  const all = `text-label text-primary-ink hover:underline`

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-xl surface">
        <div aria-hidden className="flex h-1">
          {['bg-primary', 'bg-cat-sky', 'bg-cat-lavender', 'bg-cat-rose', 'bg-cat-peach', 'bg-cat-amber', 'bg-cat-lime', 'bg-cat-teal'].map((c) => <span key={c} className={`flex-1 ${c}`} />)}
        </div>
        <div className="space-y-5 p-5 md:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="overline-label">Total saldo rekening</p>
              <Money value={totals.totalBalance} direction={totals.totalBalance < 0 ? 'auto' : 'neutral'} className="mt-1 block text-display md:text-display-xl" />
            </div>
            <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary-ink"><Wallet size={22} strokeWidth={1.75} /></span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Pemasukan periode', icon: ArrowDownLeft, tile: 'bg-primary-subtle text-income', value: <Money value={period.total_income} direction="income" className="text-body-strong" /> },
              { label: 'Pengeluaran', icon: ArrowUpRight, tile: 'bg-expense-subtle text-expense', value: <Money value={period.total_spent} direction="expense" className="text-body-strong" /> },
              { label: Number(period.unallocated) < 0 ? 'Kekurangan dana' : 'Belum dialokasikan', icon: CircleDashed,
                tile: Number(period.unallocated) < 0 ? 'bg-danger-subtle text-danger' : 'bg-cat-sky-subtle text-cat-sky',
                value: <Money value={period.unallocated} direction={Number(period.unallocated) < 0 ? 'auto' : 'neutral'} className="text-body-strong" /> },
            ].map((m) => (
              <div key={m.label} className="flex items-center gap-3 rounded-lg bg-bg-200 px-3 py-2.5">
                <span aria-hidden className={`inline-flex size-9 shrink-0 items-center justify-center rounded-md ${m.tile}`}><m.icon size={18} strokeWidth={1.75} /></span>
                <div className="min-w-0"><p className="truncate text-caption text-ink-muted">{m.label}</p>{m.value}</div>
              </div>
            ))}
          </div>
          {budget?.length ? (
            <SpectrumBar label="Alokasi anggaran periode ini" total={Number(period.total_planned)}
              segments={(budget as BudgetVsActual[]).filter((r) => !r.parent_id).map((r) => ({
                key: r.category_id, label: r.category_name, value: Number(r.planned_amount),
                className: styles[r.category_id] ? colorClass[styles[r.category_id].color].solid : 'bg-line-strong',
              }))} />
          ) : null}
          <p className="flex items-center gap-1.5 text-caption text-ink-subtle"><CalendarRange aria-hidden size={14} />
            Periode {formatDateLong(period.start_date)} – {formatDateLong(period.end_date)} · {totals.activeAccounts} rekening aktif
          </p>
        </div>
      </section>

      {trendData.length > 1 && (
        <section className="space-y-3">
          <SectionHeader icon={<TrendingUp />} iconClass="text-cat-sky" title="Arus kas per periode" description="Pemasukan vs pengeluaran, garis = selisih." />
          <div className="rounded-xl surface p-4 md:p-5"><CashflowTrendChart data={trendData} /></div>
        </section>
      )}

      <section className="space-y-3">
        <SectionHeader icon={<Wallet />} iconClass="text-cat-lavender" title="Rekening" action={<Link href={`/h/${hid}/accounts`} className={all}>Semua</Link>} />
        {active.length ? (
          <AccountCarousel hid={hid} accounts={active.slice(0, 8)} />
        ) : (
          <EmptyState icon={<Wallet size={26} />} iconClass="bg-cat-lavender-subtle text-cat-lavender" title="Belum ada rekening" action={<ButtonLink href={`/h/${hid}/accounts`} size="sm">Tambah rekening</ButtonLink>}>
            Tambahkan rekening bank, dompet digital, atau uang tunai beserta saldo awalnya.
          </EmptyState>
        )}
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-3">
          <SectionHeader icon={<PiggyBank />} iconClass="text-cat-amber" title="Anggaran" action={<Link href={`/h/${hid}/budgets`} className={all}>Semua</Link>} />
          {budget?.length ? (
            <BudgetList rows={budget as BudgetVsActual[]} limit={5} styles={styles} />
          ) : (
            <EmptyState icon={<PiggyBank size={26} />} iconClass="bg-cat-amber-subtle text-cat-amber" title="Anggaran belum dialokasikan" action={<ButtonLink href={`/h/${hid}/budgets`} size="sm" variant="secondary">Atur anggaran</ButtonLink>}>
              Buat aturan alokasi (persentase, nominal tetap, atau sisa dana), lalu hitung alokasi dari pemasukan periode ini.
            </EmptyState>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader icon={<ReceiptText />} iconClass="text-cat-sky" title="Transaksi terbaru" action={<Link href={`/h/${hid}/history`} className={all}>Riwayat</Link>} />
          {recent.rows.length ? (
            <TransactionList householdId={hid} transactions={recent.rows} grouped={false} styles={styles} />
          ) : (
            <EmptyState icon={<ReceiptText size={26} />} iconClass="bg-cat-sky-subtle text-cat-sky" title="Belum ada transaksi"
              action={active.length ? <ButtonLink href={`/h/${hid}/add`} scroll={false} size="sm">Tambah transaksi</ButtonLink> : undefined}>
              Catat pemasukan pertama Anda, misalnya gaji bulan ini.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  )
}
