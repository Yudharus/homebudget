import { PiggyBank } from 'lucide-react'
import { formatDateLong, todayIn } from '@homebudget/shared/dates'
import type { AllocationMethod, BudgetVsActual, Category, PeriodSummary } from '@homebudget/shared/types'
import { Badge } from '@/components/atoms/Badge'
import { Dropdown } from '@/components/molecules/Dropdown'
import { CalendarRange, Lock, PieChart as PieIcon, Scale, TrendingDown } from 'lucide-react'
import { categoryIconKey } from '@/lib/category-icons'
import { categoryColorKey, categoryStyleMap, colorVar } from '@/lib/category-colors'
import { Money } from '@/components/atoms/Money'
import { Alert } from '@/components/molecules/Alert'
import { EmptyState } from '@/components/molecules/EmptyState'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { AllocationDonut } from '@/components/organisms/budgets/AllocationDonut'
import { BudgetVsActualChart } from '@/components/organisms/budgets/BudgetVsActualChart'
import { BarChart3 } from 'lucide-react'
import { AddRuleSheet, AllocationRuleTable, PeriodActions, type RuleView } from '@/components/organisms/budgets/BudgetForms'
import { BudgetList } from '@/components/organisms/budgets/BudgetList'
import { BudgetSummary } from '@/components/organisms/budgets/BudgetSummary'
import { allocatePeriod, closePeriod, createRule, endRule } from '@/lib/actions/budgets'
import { getCategories, getCurrentPeriod, getHousehold, getPeriods } from '@/lib/data'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Budgets' }

export default async function BudgetsPage({ params, searchParams }: { params: Promise<{ hid: string }>; searchParams: Promise<{ period?: string }> }) {
  const { hid } = await params
  const sp = await searchParams
  const supabase = await createClient()
  const [household, current, periods, categories] = await Promise.all([getHousehold(hid), getCurrentPeriod(hid), getPeriods(hid), getCategories(hid)])
  const periodId = periods.some((p) => p.id === sp.period) ? sp.period! : current.budget_period_id
  const today = todayIn(household.timezone)

  const [{ data: summary }, { data: bva }, { data: spend }, { data: rules }] = await Promise.all([
    supabase.from('v_period_summary').select('*').eq('budget_period_id', periodId).single(),
    supabase.from('v_budget_vs_actual').select('*').eq('budget_period_id', periodId),
    supabase.from('v_category_spend').select('category_id, spent').eq('budget_period_id', periodId),
    supabase.from('allocation_rules').select('id, category_id, method, value, priority, effective_from, effective_to, is_active, categories(name)')
      .eq('household_id', hid).eq('is_active', true).or(`effective_to.is.null,effective_to.gte.${today}`).order('priority'),
  ])
  const s = summary as PeriodSummary
  const rows = (bva ?? []) as BudgetVsActual[]
  const byId = new Map(categories.map((c) => [c.id, c]))
  const allocated = new Set(rows.map((r) => r.category_id))

  // Rincian subkategori di bawah induknya, dan pengeluaran di luar anggaran (nilai per kategori dari view, tanpa penjumlahan di JS).
  const subSpend = new Map<string, { name: string; actual: number }[]>()
  const unbudgeted: { name: string; actual: number }[] = []
  for (const r of spend ?? []) {
    const c = byId.get(r.category_id) as Category | undefined
    if (!c) continue
    const parentId = c.parent_id ?? c.id
    if (c.parent_id && allocated.has(parentId)) subSpend.set(parentId, [...(subSpend.get(parentId) ?? []), { name: c.name, actual: Number(r.spent) }])
    if (!allocated.has(parentId)) unbudgeted.push({ name: c.parent_id ? `${byId.get(c.parent_id)?.name} › ${c.name}` : c.name, actual: Number(r.spent) })
  }
  const ruleViews: RuleView[] = (rules ?? []).map((r) => ({
    id: r.id, categoryName: (r.categories as unknown as { name: string } | null)?.name ?? '—', method: r.method as AllocationMethod,
    value: r.value === null ? null : Number(r.value), priority: r.priority, effectiveFrom: r.effective_from, effectiveTo: r.effective_to,
  }))
  const ruleCategories = categories.filter((c) => !c.parent_id && !c.is_archived && c.kind !== 'income').map((c) => ({ id: c.id, name: c.name, kind: c.kind, icon: categoryIconKey(c), color: categoryColorKey(c) }))
  const styles = categoryStyleMap(categories)
  const donut = rows.filter((r) => !r.parent_id).map((r) => ({ name: r.category_name, value: Number(r.planned_amount), color: styles[r.category_id] ? colorVar(styles[r.category_id].color) : undefined })).sort((a, b) => b.value - a.value)
  const card = 'rounded-lg surface'

  return (
    <div className="space-y-6">
      <SectionHeader as="h1" icon={<PiggyBank />} iconClass="text-cat-amber" title="Anggaran" description={`${formatDateLong(s.start_date)} – ${formatDateLong(s.end_date)}`}
        action={
          <form method="get" className="w-44">
            <Dropdown id="period" name="period" label="Pilih periode" defaultValue={periodId} submitOnChange searchPlaceholder="Cari periode"
              options={periods.map((p) => ({ value: p.id, label: p.name, icon: p.status === 'closed' ? <Lock strokeWidth={1.75} /> : <CalendarRange strokeWidth={1.75} />, meta: p.status === 'closed' ? 'Tutup' : undefined }))} />
          </form>
        } />

      <BudgetSummary summary={s} />
      <PeriodActions householdId={hid} periodId={periodId} closed={s.status === 'closed'} allocateAction={allocatePeriod} closeAction={closePeriod} />
      {Number(s.unallocated) < 0 && (
        <Alert tone="danger" title="Anggaran melebihi pemasukan">
          Kekurangan <Money value={-Number(s.unallocated)} className="font-semibold" />. Kategori bertanda &quot;Belum terdanai&quot; tidak tertutup pemasukan sesuai urutan prioritas.
        </Alert>
      )}

      {rows.some((r) => !r.parent_id) && (
        <section className={`${card} p-4 md:p-5`}>
          <h2 className="mb-3 flex items-center gap-2 text-h3"><BarChart3 aria-hidden size={18} className="text-cat-periwinkle" /> Anggaran vs realisasi</h2>
          <BudgetVsActualChart data={rows.filter((r) => !r.parent_id).sort((a, b) => Number(b.planned_amount) - Number(a.planned_amount)).map((r) => ({
            name: r.category_name, planned: Number(r.planned_amount), actual: Number(r.actual_amount),
            color: styles[r.category_id] ? colorVar(styles[r.category_id].color) : 'var(--primary)' }))} />
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="space-y-3">
          <SectionHeader icon={<Scale strokeWidth={1.75} />} iconClass="text-cat-amber" title="Realisasi per kategori" description="Basis kas: pengeluaran + cicilan − refund." />
          {rows.length ? <BudgetList rows={rows} subSpend={subSpend} styles={styles} /> : (
            <EmptyState icon={<PiggyBank size={26} />} iconClass="bg-cat-amber-subtle text-cat-amber" title="Belum ada alokasi">Tambahkan aturan alokasi, catat pemasukan, lalu tekan &quot;Hitung alokasi&quot;.</EmptyState>
          )}
          {unbudgeted.length > 0 && (
            <div className={card}>
              <p className="flex items-center gap-2 px-4 pt-3 text-body-strong"><TrendingDown aria-hidden size={18} className="text-expense" /> Pengeluaran di luar anggaran</p>
              <ul className="divide-y divide-line">
                {unbudgeted.map((u) => (
                  <li key={u.name} className="flex justify-between px-4 py-2 text-body-sm"><span className="text-ink-muted">{u.name}</span><Money value={u.actual} direction="expense" /></li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <aside className="space-y-6">
          {donut.some((d) => d.value > 0) && (
            <section className={`${card} p-4`}>
              <h2 className="mb-3 flex items-center gap-2 text-h3"><PieIcon aria-hidden size={18} className="text-cat-lavender" /> Alokasi</h2>
              <AllocationDonut data={donut} />
            </section>
          )}
          <section className={card}>
            <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
              <h2 className="flex items-center gap-2 text-h3"><Scale aria-hidden size={18} className="text-cat-teal" /> Aturan alokasi</h2>
              <AddRuleSheet householdId={hid} categories={ruleCategories} defaultFrom={current.start_date} action={createRule} />
            </div>
            <AllocationRuleTable householdId={hid} rules={ruleViews} today={today} endAction={endRule} />
            <p className="border-t border-line px-4 py-3 text-caption text-ink-subtle">
              Urutan: nominal tetap & persentase (per prioritas), lalu sisa dana dibagi ke aturan <Badge className="h-5">Sisa dana</Badge> sesuai bobot.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
