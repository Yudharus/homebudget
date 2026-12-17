import { formatDateLong, formatDateShort } from '@homebudget/shared/dates'
import { formatRupiah } from '@homebudget/shared/rupiah'
import { txnTypeLabel } from '@homebudget/shared/labels'
import type { TransactionWithLegs } from '@homebudget/shared/types'
import { Badge } from '@/components/atoms/Badge'
import { TransactionRow, type RowDirection } from '@/components/molecules/TransactionRow'
import type { ActionState } from '@/lib/actions/result'
import { VoidTransactionButton } from './VoidTransactionButton'
import { ArrowLeftRight, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { CATEGORY_ICONS, categoryIcon } from '@/lib/category-icons'
import { colorClass, type CategoryStyle } from '@/lib/category-colors'

type Mapped = { id: string; icon?: LucideIcon; iconClass?: string; title: string; meta: string; amount: number; direction: RowDirection; date: string; voided: boolean; voidReason: string | null }

/** Pemetaan baris database → props TransactionRow. `accountId` = sudut pandang satu rekening (halaman detail). */
export function mapTransaction(t: TransactionWithLegs, accountId?: string, styles?: Record<string, CategoryStyle>): Mapped {
  const legs = t.ledger_entries ?? []
  const leg = accountId ? legs.find((l) => l.account_id === accountId) : undefined
  const names = legs.map((l) => l.accounts?.name).filter(Boolean)
  let direction: RowDirection
  let amount = Number(t.amount)
  if (t.type === 'transfer') {
    direction = leg ? (Number(leg.amount) > 0 ? 'income' : 'expense') : 'transfer'
  } else if (t.type === 'adjustment') {
    direction = 'adjustment'
    amount = Number((leg ?? legs[0])?.amount ?? t.amount)
  } else {
    const signed = Number((leg ?? legs[0])?.amount ?? 0)
    direction = signed >= 0 ? 'income' : 'expense'
  }
  const from = legs.find((l) => Number(l.amount) < 0)?.accounts?.name
  const to = legs.find((l) => Number(l.amount) > 0)?.accounts?.name
  const accountText = t.type === 'transfer' ? `${from ?? '?'} → ${to ?? '?'}` : names.join(', ')
  const category = t.categories?.name
  const title = t.description || category || txnTypeLabel[t.type]
  const meta = [accountText, title === category ? null : category, formatDateShort(t.transaction_date)].filter(Boolean).join(' · ')
  const style = t.category_id ? styles?.[t.category_id] : undefined
  const icon = t.type === 'transfer' ? ArrowLeftRight : t.type === 'adjustment' ? SlidersHorizontal
    : style ? CATEGORY_ICONS[style.icon] : t.categories ? categoryIcon(t.categories) : undefined
  const iconClass = style && t.type !== 'transfer' && t.type !== 'adjustment' ? colorClass[style.color].tile : undefined
  return { id: t.id, icon, iconClass, title, meta, amount, direction, date: t.transaction_date, voided: t.is_void, voidReason: t.void_reason }
}

export function TransactionList({ householdId, transactions, accountId, voidAction, grouped = true, styles }: {
  householdId: string
  transactions: TransactionWithLegs[]
  accountId?: string
  voidAction?: (s: ActionState, fd: FormData) => Promise<ActionState>
  grouped?: boolean
  /** Ikon & warna per kategori (categoryStyleMap). */
  styles?: Record<string, CategoryStyle>
}) {
  const rows = transactions.map((t) => mapTransaction(t, accountId, styles))
  const groups = new Map<string, Mapped[]>()
  for (const r of rows) groups.set(grouped ? r.date : 'all', [...(groups.get(grouped ? r.date : 'all') ?? []), r])

  return (
    <div className="space-y-4">
      {[...groups.entries()].map(([date, items]) => (
        <section key={date} aria-label={grouped ? formatDateLong(date) : 'Transaksi'}>
          {grouped && <h3 className="overline-label mb-2 px-1">{formatDateLong(date)}</h3>}
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-bg-100">
            {items.map((r) => (
              <li key={r.id}>
                <TransactionRow
                  title={r.title}
                  icon={r.icon}
                  iconClass={r.iconClass}
                  meta={r.voided ? `Dibatalkan: ${r.voidReason ?? '-'}` : r.meta}
                  amount={r.amount}
                  direction={r.direction}
                  voided={r.voided}
                  trailing={
                    r.voided ? <Badge className="ml-1">Batal</Badge>
                      : voidAction ? <VoidTransactionButton householdId={householdId} transactionId={r.id} title={r.title} detail={`${formatRupiah(r.amount)} · ${r.meta}`} action={voidAction} />
                      : null
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
