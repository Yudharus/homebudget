import type { PeriodSummary } from '@homebudget/shared/types'
import { Money } from '@/components/atoms/Money'
import { StatTile } from '@/components/molecules/StatTile'
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet } from 'lucide-react'

/** "Sisa anggaran" berbeda dari "Total saldo rekening": label dibuat eksplisit. */
export function BudgetSummary({ summary }: { summary: PeriodSummary }) {
  const unallocated = Number(summary.unallocated)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile icon={<ArrowDownLeft />} label="Pemasukan periode" value={<Money value={summary.total_income} direction="income" />} />
      <StatTile icon={<PiggyBank />} label="Dianggarkan" value={<Money value={summary.total_planned} />} />
      <StatTile icon={<ArrowUpRight />} label="Terpakai" value={<Money value={summary.total_spent} direction="expense" />} hint={Number(summary.total_saved) > 0 ? <>Ditabung <Money value={summary.total_saved} /></> : undefined} />
      <StatTile
        icon={unallocated < 0 ? <AlertTriangle className="text-danger" /> : <Wallet />}
        label={unallocated < 0 ? 'Kekurangan dana' : 'Belum dialokasikan'}
        value={<Money value={unallocated} direction={unallocated < 0 ? 'expense' : 'neutral'} className={unallocated < 0 ? 'text-danger' : ''} />}
        hint={unallocated < 0 ? 'Anggaran melebihi pemasukan.' : undefined}
      />
    </div>
  )
}
