import { ReceiptText } from 'lucide-react'
import { EmptyState } from '@/components/molecules/EmptyState'
import { Pagination } from '@/components/molecules/Pagination'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { HistoryFilters } from '@/components/organisms/transactions/HistoryFilters'
import { TransactionList } from '@/components/organisms/transactions/TransactionList'
import { voidTransaction } from '@/lib/actions/transactions'
import { getAccounts, getCategories, getPeriods } from '@/lib/data'
import { listTransactions } from '@/lib/transactions'
import { categoryIconKey, subCategoryIconKey } from '@/lib/category-icons'
import { categoryColorKey, categoryStyleMap } from '@/lib/category-colors'
import { History } from 'lucide-react'

export const metadata = { title: 'History' }

type SP = { period?: string; account?: string; category?: string; type?: string; voided?: string; page?: string }

export default async function HistoryPage({ params, searchParams }: { params: Promise<{ hid: string }>; searchParams: Promise<SP> }) {
  const { hid } = await params
  const sp = await searchParams
  const [accounts, categories, periods] = await Promise.all([getAccounts(hid), getCategories(hid), getPeriods(hid)])
  const parents = categories.filter((c) => !c.parent_id)
  const categoryIds = sp.category ? [sp.category, ...categories.filter((c) => c.parent_id === sp.category).map((c) => c.id)] : undefined
  const page = Number(sp.page ?? 1) || 1
  const { rows, hasNext } = await listTransactions(hid, {
    periodId: sp.period || undefined,
    accountId: sp.account || undefined,
    categoryIds,
    type: sp.type || undefined,
    includeVoided: sp.voided === 'on',
    page,
  })
  const styles = categoryStyleMap(categories)
  const base = `/h/${hid}/history`
  const hrefFor = (p: number) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== 'page' && v) as [string, string][])
    q.set('page', String(p))
    return `${base}?${q}`
  }
  return (
    <div className="space-y-6">
      <SectionHeader as="h1" icon={<History />} iconClass="text-cat-sky" title="Riwayat transaksi" description="Transaksi tidak dihapus: batalkan dengan alasan, lalu catat ulang bila perlu." />
      <HistoryFilters
        basePath={base}
        periods={periods.map((p) => ({ id: p.id, name: p.name, closed: p.status === 'closed' }))}
        accounts={accounts.map((a) => ({ id: a.account_id, name: a.name, type: a.account_type }))}
        categories={parents.map((p) => ({ id: p.id, name: p.name, icon: categoryIconKey(p), color: categoryColorKey(p),
          children: categories.filter((c) => c.parent_id === p.id).map((c) => ({ id: c.id, name: c.name, icon: subCategoryIconKey(c, p), color: styles[c.id].color })) }))}
        values={{ period: sp.period, account: sp.account, category: sp.category, type: sp.type, voided: sp.voided === 'on' }}
      />
      {rows.length ? (
        <TransactionList householdId={hid} transactions={rows} accountId={sp.account || undefined} voidAction={voidTransaction} styles={styles} />
      ) : (
        <EmptyState icon={<ReceiptText size={26} />} iconClass="bg-cat-sky-subtle text-cat-sky" title="Tidak ada transaksi">Tidak ada transaksi yang cocok dengan filter ini.</EmptyState>
      )}
      {(page > 1 || hasNext) && <Pagination page={page} hasNext={hasNext} hrefFor={hrefFor} />}
    </div>
  )
}
