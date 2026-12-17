import Link from 'next/link'
import { PiggyBank, ReceiptText, Wallet } from 'lucide-react'
import { formatDateLong } from '@homebudget/shared/dates'
import type { BudgetVsActual } from '@homebudget/shared/types'
import { ButtonLink } from '@/components/atoms/Button'
import { Money } from '@/components/atoms/Money'
import { EmptyState } from '@/components/molecules/EmptyState'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { AccountCarousel } from '@/components/organisms/accounts/AccountCarousel'
import { BudgetList } from '@/components/organisms/budgets/BudgetList'
import { TransactionList } from '@/components/organisms/transactions/TransactionList'
import { getAccounts, getCurrentPeriod, getTotals } from '@/lib/data'
import { listTransactions } from '@/lib/transactions'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Home' }

export default async function HomePage({ params }: { params: Promise<{ hid: string }> }) {
  const { hid } = await params
  const supabase = await createClient()
  const period = await getCurrentPeriod(hid)
  const [accounts, totals, recent, { data: budget }] = await Promise.all([
    getAccounts(hid),
    getTotals(hid),
    listTransactions(hid, { pageSize: 8 }),
    supabase.from('v_budget_vs_actual').select('*').eq('budget_period_id', period.budget_period_id),
  ])
  const active = accounts.filter((a) => a.is_active)
  const all = `text-label text-primary-ink hover:underline`

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-line bg-bg-100 p-5 md:p-8">
        <p className="overline-label">Total saldo rekening</p>
        <Money value={totals.totalBalance} direction={totals.totalBalance < 0 ? 'auto' : 'neutral'} className="mt-1 block text-display md:text-display-xl" />
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-body-sm text-ink-muted">
          <span>Pemasukan periode <Money value={period.total_income} direction="income" className="text-body-strong" /></span>
          <span>Pengeluaran <Money value={period.total_spent} direction="expense" className="text-body-strong" /></span>
          <span>Belum dialokasikan <Money value={period.unallocated} direction={Number(period.unallocated) < 0 ? 'auto' : 'neutral'} className="text-body-strong" /></span>
        </div>
        <p className="mt-3 text-caption text-ink-subtle">
          Periode {formatDateLong(period.start_date)} – {formatDateLong(period.end_date)} · {totals.activeAccounts} rekening aktif
        </p>
      </section>

      <section className="space-y-3">
        <SectionHeader title="Rekening" action={<Link href={`/h/${hid}/accounts`} className={all}>Semua</Link>} />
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
          <SectionHeader title="Anggaran" action={<Link href={`/h/${hid}/budgets`} className={all}>Semua</Link>} />
          {budget?.length ? (
            <BudgetList rows={budget as BudgetVsActual[]} limit={5} />
          ) : (
            <EmptyState icon={<PiggyBank size={28} />} title="Anggaran belum dialokasikan" action={<ButtonLink href={`/h/${hid}/budgets`} size="sm" variant="secondary">Atur anggaran</ButtonLink>}>
              Buat aturan alokasi (persentase, nominal tetap, atau sisa dana), lalu hitung alokasi dari pemasukan periode ini.
            </EmptyState>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title="Transaksi terbaru" action={<Link href={`/h/${hid}/history`} className={all}>Riwayat</Link>} />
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
