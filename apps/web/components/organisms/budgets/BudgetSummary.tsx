import type { PeriodSummary } from '@homebudget/shared/types'
import { Money } from '@/components/atoms/Money'
import { StatTile } from '@/components/molecules/StatTile'
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet } from 'lucide-react'

/** "Sisa anggaran" berbeda dari "Total saldo rekening": label dibuat eksplisit. */
export function BudgetSummary({ summary }: { summary: PeriodSummary }) {
  const unallocated = Number(summary.unallocated)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile index={0} icon={<ArrowDownLeft />} accentClass="bg-primary-subtle text-income" label="Pemasukan periode" value={<Money value={summary.total_income} direction="income" />} />
      <StatTile index={1} icon={<PiggyBank />} accentClass="bg-cat-lavender-subtle text-cat-lavender" label="Dianggarkan" value={<Money value={summary.total_planned} />} />
      <StatTile index={2} icon={<ArrowUpRight />} accentClass="bg-expense-subtle text-expense" label="Terpakai" value={<Money value={summary.total_spent} direction="expense" />} hint={Number(summary.total_saved) > 0 ? <>Ditabung <Money value={summary.total_saved} /></> : undefined} />
      <StatTile index={3}
        icon={unallocated < 0 ? <AlertTriangle /> : <Wallet />}
        accentClass={unallocated < 0 ? 'bg-danger-subtle text-danger' : 'bg-cat-sky-subtle text-cat-sky'}
        label={unallocated < 0 ? 'Kekurangan dana' : 'Belum dialokasikan'}
        value={<Money value={unallocated} direction={unallocated < 0 ? 'expense' : 'neutral'} className={unallocated < 0 ? 'text-danger' : ''} />}
        hint={unallocated < 0 ? 'Anggaran melebihi pemasukan.' : undefined}
      />
    </div>
  )
}
