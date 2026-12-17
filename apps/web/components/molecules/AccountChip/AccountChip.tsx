import { Banknote, CreditCard, Landmark, LineChart, Wallet, CircleDashed } from 'lucide-react'
import type { AccountType } from '@homebudget/shared/types'
import { Money } from '@/components/atoms/Money'
import { cn } from '@/lib/cn'

export const accountIcons: Record<AccountType, typeof Landmark> = {
  bank: Landmark,
  e_wallet: Wallet,
  cash: Banknote,
  credit_card: CreditCard,
  investment: LineChart,
  other: CircleDashed,
}

/** Kartu rekening ringkas: ikon jenis, nama, institusi, saldo. */
export function AccountChip({ name, type, institution, balance, inactive = false, className }: {
  name: string
  type: AccountType
  institution?: string | null
  balance: number
  inactive?: boolean
  className?: string
}) {
  const Icon = accountIcons[type]
  return (
    <div className={cn('flex min-w-0 flex-col gap-3 rounded-lg border border-line bg-bg-100 p-4', inactive && 'opacity-60', className)}>
      <div className="flex items-center gap-2 text-ink-muted">
        <Icon aria-hidden size={18} strokeWidth={1.75} />
        <span className="truncate text-body-sm">{institution || name}</span>
      </div>
      <div className="min-w-0">
        <p className="truncate text-body-strong text-ink">{name}</p>
        <Money value={balance} direction={balance < 0 ? 'auto' : 'neutral'} className="text-h3" />
      </div>
    </div>
  )
}
