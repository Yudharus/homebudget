import type { PeriodSummary } from '@homebudget/shared/types'
import { Money } from '@/components/atoms/Money'
import { StatTile } from '@/components/molecules/StatTile'

/** "Sisa anggaran" berbeda dari "Total saldo rekening": label dibuat eksplisit. */
export function BudgetSummary({ summary }: { summary: PeriodSummary }) {
  const unallocated = Number(summary.unallocated)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label="Pemasukan periode" value={<Money value={summary.total_income} direction="income" />} />
      <StatTile label="Dianggarkan" value={<Money value={summary.total_planned} />} />
      <StatTile label="Terpakai" value={<Money value={summary.total_spent} direction="expense" />} hint={Number(summary.total_saved) > 0 ? <>Ditabung <Money value={summary.total_saved} /></> : undefined} />
      <StatTile
        label={unallocated < 0 ? 'Kekurangan dana' : 'Belum dialokasikan'}
        value={<Money value={unallocated} direction={unallocated < 0 ? 'expense' : 'neutral'} className={unallocated < 0 ? 'text-danger' : ''} />}
        hint={unallocated < 0 ? 'Anggaran melebihi pemasukan.' : undefined}
      />
    </div>
  )
}
