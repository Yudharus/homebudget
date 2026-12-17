import Link from 'next/link'
import { accountTypeLabel } from '@homebudget/shared/labels'
import type { AccountBalance } from '@homebudget/shared/types'
import { AccountCard } from '@/components/molecules/AccountCard'
import { accountIcons, monogram } from '@/lib/account-icons'
import { accountCardColor } from '@/lib/category-colors'
import { cardBrand } from '@/lib/institution-brands'

/** Mobile: kartu digeser horizontal. Desktop: grid kartu. */
export function AccountCarousel({ hid, accounts }: { hid: string; accounts: (AccountBalance & { color?: string | null })[] }) {
  return (
    <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-1 pb-3 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-3 xl:grid-cols-4">
      {accounts.map((a, i) => (
        <li key={a.account_id} className="w-[82%] shrink-0 snap-start animate-rise stagger sm:w-[46%] md:w-auto" style={{ '--i': i } as React.CSSProperties}>
          <Link href={`/h/${hid}/accounts/${a.account_id}`} className="group block rounded-xl"
            aria-label={`${a.name}, saldo ${Number(a.current_balance).toLocaleString('id-ID')} rupiah`}>
            <AccountCard
              name={a.name}
              institution={a.institution}
              typeLabel={accountTypeLabel[a.account_type]}
              typeIcon={accountIcons[a.account_type]}
              mono={monogram(a.institution)}
              balance={Number(a.current_balance)}
              inactive={!a.is_active}
              brand={cardBrand({ institution: a.institution, name: a.name, accountType: a.account_type,
                color: accountCardColor({ name: a.name, color: a.color ?? null, account_type: a.account_type }) })}
              className="group-hover:-translate-y-0.5 group-hover:shadow-2"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}
