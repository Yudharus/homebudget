import Link from 'next/link'
import type { AccountBalance } from '@homebudget/shared/types'
import { accountTypeLabel } from '@homebudget/shared/labels'
import { AccountChip } from '@/components/molecules/AccountChip'
import { accountIcons, monogram } from '@/lib/account-icons'
import { accountColorKey, colorClass } from '@/lib/category-colors'

/** Mobile: geser horizontal. Desktop: grid. */
export function AccountCarousel({ hid, accounts }: { hid: string; accounts: AccountBalance[] }) {
  return (
    <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3 xl:grid-cols-4">
      {accounts.map((a) => (
        <li key={a.account_id} className="w-[72%] shrink-0 snap-start sm:w-[44%] md:w-auto">
          <Link href={`/h/${hid}/accounts/${a.account_id}`} className="block rounded-lg hover:[&>div]:bg-bg-200">
            <AccountChip name={a.name} typeIcon={accountIcons[a.account_type]} typeLabel={accountTypeLabel[a.account_type]} mono={monogram(a.institution)} tileClass={colorClass[accountColorKey({ name: a.name, color: (a as { color?: string | null }).color })].tile}
              institution={a.institution} balance={Number(a.current_balance)} inactive={!a.is_active} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
