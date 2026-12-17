import type { BudgetVsActual } from '@homebudget/shared/types'
import { BudgetProgressRow } from '@/components/molecules/BudgetProgressRow'
import { CATEGORY_ICONS } from '@/lib/category-icons'
import { colorClass, type CategoryStyle } from '@/lib/category-colors'

/** Realisasi per kategori induk; subkategori ditampilkan di bawahnya (total sub sudah teragregasi ke induk di view). */
export function BudgetList({ rows, subSpend, limit, styles }: { rows: BudgetVsActual[]; subSpend?: Map<string, { name: string; actual: number }[]>; limit?: number; styles?: Record<string, CategoryStyle> }) {
  const parents = rows.filter((r) => !r.parent_id).sort((a, b) => Number(b.pct_used ?? 0) - Number(a.pct_used ?? 0))
  const shown = limit ? parents.slice(0, limit) : parents
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-bg-100">
      {shown.map((r) => (
        <li key={r.allocation_id}>
          <BudgetProgressRow name={r.category_name} planned={Number(r.planned_amount)} actual={Number(r.actual_amount)}
            pct={r.pct_used === null ? null : Number(r.pct_used)} status={r.status} funded={r.is_funded}
            icon={styles?.[r.category_id] ? CATEGORY_ICONS[styles[r.category_id].icon] : undefined}
            iconClass={styles?.[r.category_id] ? colorClass[styles[r.category_id].color].tile : undefined}
            barClass={styles?.[r.category_id] ? colorClass[styles[r.category_id].color].solid : undefined} />
          {subSpend?.get(r.category_id)?.length ? (
            <div className="-mt-1 pr-4 pb-3 pl-[60px]">
              {subSpend.get(r.category_id)!.map((s) => (
                <BudgetProgressRow key={s.name} sub name={s.name} planned={0} actual={s.actual} pct={null} status="ok" />
              ))}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
