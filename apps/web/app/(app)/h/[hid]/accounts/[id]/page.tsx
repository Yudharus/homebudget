import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, ReceiptText, Scale, Settings2 } from 'lucide-react'
import { accountIcons, monogram } from '@/lib/account-icons'
import { formatDateLong, todayIn } from '@homebudget/shared/dates'
import { accountTypeLabel } from '@homebudget/shared/labels'
import { Badge } from '@/components/atoms/Badge'
import { Money } from '@/components/atoms/Money'
import { EmptyState } from '@/components/molecules/EmptyState'
import { Pagination } from '@/components/molecules/Pagination'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { AccountSettingsForm, AdjustBalanceForm } from '@/components/organisms/accounts/AccountForms'
import { TransactionList } from '@/components/organisms/transactions/TransactionList'
import { adjustBalance, deleteAccount, updateAccount } from '@/lib/actions/accounts'
import { voidTransaction } from '@/lib/actions/transactions'
import { getAccounts, getCategories, getHousehold } from '@/lib/data'
import { accountColorKey, categoryStyleMap, colorClass } from '@/lib/category-colors'
import { listTransactions } from '@/lib/transactions'
import { createClient } from '@/lib/supabase/server'

export default async function AccountDetailPage({ params, searchParams }: { params: Promise<{ hid: string; id: string }>; searchParams: Promise<{ page?: string }> }) {
  const { hid, id } = await params
  const page = Number((await searchParams).page ?? 1) || 1
  const supabase = await createClient()
  const [household, balances, { data: account }, categories] = await Promise.all([
    getHousehold(hid),
    getAccounts(hid),
    supabase.from('accounts').select('id, name, institution, account_type, is_active, include_in_net_worth, opening_balance, opening_balance_date, color').eq('id', id).eq('household_id', hid).maybeSingle(),
    getCategories(hid),
  ])
  if (!account) notFound()
  const balance = Number(balances.find((b) => b.account_id === id)?.current_balance ?? 0)
  const { rows, hasNext } = await listTransactions(hid, { accountId: id, includeVoided: true, page, pageSize: 25 })
  const today = todayIn(household.timezone)
  const card = 'rounded-lg border border-line bg-bg-100 p-5'
  return (
    <div className="space-y-6">
      <Link href={`/h/${hid}/accounts`} className="inline-flex items-center gap-1 text-label text-ink-muted hover:text-ink"><ChevronLeft size={16} aria-hidden /> Rekening</Link>
      <div className={card}>
        <div className="flex flex-wrap items-center gap-3">
          <span aria-hidden className={`inline-flex h-11 min-w-11 items-center justify-center rounded-md px-2 text-label font-bold tracking-wide ${colorClass[accountColorKey(account)].tile}`}>{monogram(account.institution) ?? (() => { const I = accountIcons[account.account_type as keyof typeof accountIcons]; return <I size={20} strokeWidth={1.75} /> })()}</span>
          <h1 className="text-h1">{account.name}</h1>
          <Badge className="gap-1">{(() => { const I = accountIcons[account.account_type as keyof typeof accountIcons]; return <I aria-hidden size={14} /> })()}{accountTypeLabel[account.account_type as keyof typeof accountTypeLabel]}</Badge>
          {!account.is_active && <Badge tone="warning">Nonaktif</Badge>}
        </div>
        {account.institution && <p className="text-body-sm text-ink-muted">{account.institution}</p>}
        <p className="mt-4 overline-label">Saldo saat ini</p>
        <Money value={balance} direction={balance < 0 ? 'auto' : 'neutral'} className="text-display" />
        <p className="mt-1 text-caption text-ink-subtle">
          Saldo awal <Money value={account.opening_balance} muted /> per {formatDateLong(account.opening_balance_date)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="space-y-3">
          <SectionHeader icon={<ReceiptText />} iconClass="text-cat-sky" title="Mutasi" />
          {rows.length ? (
            <TransactionList householdId={hid} transactions={rows} accountId={id} voidAction={voidTransaction} styles={categoryStyleMap(categories)} />
          ) : (
            <EmptyState icon={<ReceiptText size={26} />} iconClass="bg-cat-sky-subtle text-cat-sky" title="Belum ada mutasi" />
          )}
          {(page > 1 || hasNext) && <Pagination page={page} hasNext={hasNext} hrefFor={(p) => `/h/${hid}/accounts/${id}?page=${p}`} />}
        </section>
        <aside className="space-y-6">
          <section className={card}>
            <h2 className="mb-3 flex items-center gap-2 text-h3"><Scale aria-hidden size={18} className="text-cat-teal" /> Rekonsiliasi</h2>
            <AdjustBalanceForm householdId={hid} accountId={id} currentBalance={balance} today={today} action={adjustBalance} />
          </section>
          <section className={card}>
            <h2 className="mb-3 flex items-center gap-2 text-h3"><Settings2 aria-hidden size={18} className="text-cat-periwinkle" /> Pengaturan rekening</h2>
            <AccountSettingsForm householdId={hid} account={account} action={updateAccount} deleteAction={deleteAccount} />
          </section>
        </aside>
      </div>
    </div>
  )
}
