import 'server-only'
import type { TransactionWithLegs } from '@homebudget/shared/types'
import { createClient } from '@/lib/supabase/server'

export const TXN_SELECT =
  'id, type, amount, transaction_date, description, note, is_void, void_reason, category_id, categories(name, icon, kind), ledger_entries(account_id, amount, accounts(name))'

export type TxnFilter = {
  periodId?: string
  accountId?: string
  categoryIds?: string[]
  type?: string
  includeVoided?: boolean
  page?: number
  pageSize?: number
}

/** Daftar transaksi + leg ledger. Filter rekening memakai embed alias kedua agar leg lawan transfer tetap terbaca. */
export async function listTransactions(hid: string, f: TxnFilter = {}) {
  const supabase = await createClient()
  const size = f.pageSize ?? 30
  const page = Math.max(1, f.page ?? 1)
  const select = f.accountId ? `${TXN_SELECT}, filter_leg:ledger_entries!inner(account_id)` : TXN_SELECT
  let q = supabase.from('transactions').select(select).eq('household_id', hid)
  if (f.accountId) q = q.eq('filter_leg.account_id', f.accountId)
  if (f.periodId) q = q.eq('budget_period_id', f.periodId)
  if (f.categoryIds?.length) q = q.in('category_id', f.categoryIds)
  if (f.type) q = q.eq('type', f.type)
  if (!f.includeVoided) q = q.eq('is_void', false)
  const { data, error } = await q
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false })
    .range((page - 1) * size, page * size) // satu baris ekstra untuk tahu ada halaman berikutnya
  if (error) throw error
  const rows = (data ?? []) as unknown as TransactionWithLegs[]
  return { rows: rows.slice(0, size), hasNext: rows.length > size, page }
}
