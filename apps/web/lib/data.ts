import 'server-only'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import type { AccountBalance, BudgetPeriod, Category, Household, PeriodSummary } from '@homebudget/shared/types'
import { createClient } from '@/lib/supabase/server'
import { categoryIconKey, subCategoryIconKey } from '@/lib/category-icons'
import { categoryColorKey, subCategoryColorKey } from '@/lib/category-colors'

/** Household aktif. RLS hanya mengembalikan household milik pengguna, selain itu 404. */
export const getHousehold = cache(async (hid: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(hid)) notFound()
  const supabase = await createClient()
  const { data } = await supabase
    .from('households')
    .select('id, name, base_currency, timezone, period_start_day, emergency_target_months')
    .eq('id', hid)
    .maybeSingle()
  if (!data) notFound()
  return data as Household
})

export const getMember = cache(async (hid: string) => {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const uid = claims?.claims.sub ?? ''
  const [{ data: member }, { data: profile }] = await Promise.all([
    supabase.from('household_members').select('display_name').eq('household_id', hid).eq('user_id', uid).maybeSingle(),
    supabase.from('profiles').select('full_name').eq('id', uid).maybeSingle(),
  ])
  return {
    userId: uid,
    email: (claims?.claims.email as string | undefined) ?? '',
    displayName: profile?.full_name ?? member?.display_name ?? null,
  }
})

export const getAccounts = cache(async (hid: string) => {
  const supabase = await createClient()
  const [{ data, error }, { data: extra }] = await Promise.all([
    supabase
      .from('v_account_balances')
      .select('account_id, household_id, name, account_type, institution, is_active, include_in_net_worth, opening_balance, current_balance')
      .eq('household_id', hid)
      .order('is_active', { ascending: false })
      .order('name'),
    // Warna & urutan tidak ada di view saldo; diambil dari tabel accounts.
    supabase.from('accounts').select('id, color, sort_order').eq('household_id', hid),
  ])
  if (error) throw error
  const meta = new Map((extra ?? []).map((a) => [a.id as string, a]))
  return ((data ?? []) as AccountBalance[])
    .map((a) => ({ ...a, color: (meta.get(a.account_id)?.color as string | null) ?? null, sort_order: Number(meta.get(a.account_id)?.sort_order ?? 0) }))
    .sort((x, y) => Number(y.is_active) - Number(x.is_active) || x.sort_order - y.sort_order || x.name.localeCompare(y.name))
})

export const getTotals = cache(async (hid: string) => {
  const supabase = await createClient()
  const { data } = await supabase.from('v_household_totals').select('total_balance, active_accounts').eq('household_id', hid).maybeSingle()
  return { totalBalance: Number(data?.total_balance ?? 0), activeAccounts: Number(data?.active_accounts ?? 0) }
})

export const getCategories = cache(async (hid: string) => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('categories')
    .select('id, household_id, parent_id, kind, name, is_essential, icon, color, sort_order, is_archived')
    .eq('household_id', hid)
    .order('sort_order')
    .order('name')
  if (error) throw error
  return (data ?? []) as Category[]
})

/** Periode berjalan (dibuat bila belum ada) beserta ringkasannya. */
export const getCurrentPeriod = cache(async (hid: string) => {
  const supabase = await createClient()
  const { data: periodId, error } = await supabase.rpc('ensure_current_period', { p_household_id: hid })
  if (error) throw error
  const { data } = await supabase.from('v_period_summary').select('*').eq('budget_period_id', periodId as string).single()
  return data as PeriodSummary
})

export const getPeriods = cache(async (hid: string) => {
  const supabase = await createClient()
  const { data } = await supabase
    .from('budget_periods')
    .select('id, household_id, name, start_date, end_date, status, allocated_income')
    .eq('household_id', hid)
    .order('start_date', { ascending: false })
    .limit(24)
  return (data ?? []) as BudgetPeriod[]
})

/** Kategori untuk form transaksi: aktif, dikelompokkan per induk ("Induk › Sub"). */
export function categoryOptions(categories: Category[], kind: Category['kind']) {
  const active = categories.filter((c) => c.kind === kind && !c.is_archived)
  const parents = active.filter((c) => !c.parent_id)
  return parents.map((p) => ({
    id: p.id,
    name: p.name,
    icon: categoryIconKey(p),
    color: categoryColorKey(p),
    children: active.filter((c) => c.parent_id === p.id).map((c) => ({ id: c.id, name: c.name, icon: subCategoryIconKey(c, p), color: subCategoryColorKey(c, p) })),
  }))
}
