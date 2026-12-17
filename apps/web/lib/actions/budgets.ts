'use server'
import { revalidatePath } from 'next/cache'
import { allocationRuleInput } from '@homebudget/shared/schemas'
import { createClient } from '@/lib/supabase/server'
import { type ActionState, dbError, invalid, success, formStr } from './result'

export async function createRule(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = allocationRuleInput.safeParse({
    householdId: formStr(fd, 'householdId'),
    categoryId: formStr(fd, 'categoryId'),
    method: formStr(fd, 'method'),
    value: formStr(fd, 'value'),
    priority: formStr(fd, 'priority') || 100,
    effectiveFrom: formStr(fd, 'effectiveFrom'),
  })
  if (!parsed.success) return invalid(parsed.error)
  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.from('allocation_rules').insert({
    household_id: v.householdId,
    category_id: v.categoryId,
    method: v.method,
    value: v.value ?? null,
    priority: v.priority,
    effective_from: v.effectiveFrom,
  })
  if (error) {
    if (error.code === '23505') return { ok: false, message: 'Kategori ini sudah punya aturan aktif. Hentikan aturan lama dulu.', at: Date.now() }
    return dbError(error)
  }
  revalidatePath(`/h/${v.householdId}/budgets`)
  return success('Aturan alokasi ditambahkan. Jalankan "Hitung alokasi" untuk menerapkannya.')
}

/** Aturan tidak dihapus agar snapshot lama tetap bermakna: diberi tanggal berakhir. */
export async function endRule(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  const id = formStr(fd, 'ruleId') ?? ''
  const endDate = formStr(fd, 'endDate') ?? ''
  const supabase = await createClient()
  const { data: rule } = await supabase.from('allocation_rules').select('effective_from').eq('id', id).single()
  const patch = rule && endDate < rule.effective_from ? { is_active: false } : { effective_to: endDate }
  const { error } = await supabase.from('allocation_rules').update(patch).eq('id', id).eq('household_id', hid)
  if (error) return dbError(error)
  revalidatePath(`/h/${hid}/budgets`)
  return success('Aturan dihentikan.')
}

export async function allocatePeriod(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  const mode = formStr(fd, 'mode') === 'incremental' ? 'incremental' : 'recalculate'
  const supabase = await createClient()
  const { error } = await supabase.rpc('allocate_budget_period', { p_period_id: formStr(fd, 'periodId'), p_mode: mode })
  if (error) return dbError(error)
  revalidatePath(`/h/${hid}`, 'layout')
  return success(mode === 'incremental' ? 'Pemasukan tambahan dialokasikan.' : 'Alokasi dihitung ulang dari seluruh pemasukan periode ini.')
}

export async function closePeriod(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  if ((formStr(fd, 'confirm') ?? '').trim().toUpperCase() !== 'TUTUP') {
    return { ok: false, errors: { confirm: 'Ketik TUTUP untuk mengonfirmasi' }, at: Date.now() }
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc('close_budget_period', { p_period_id: formStr(fd, 'periodId') })
  if (error) return dbError(error)
  revalidatePath(`/h/${hid}`, 'layout')
  return success('Periode ditutup. Transaksi di tanggal periode ini tidak bisa diubah lagi.')
}
