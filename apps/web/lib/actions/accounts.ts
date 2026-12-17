'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { accountInput, adjustBalanceInput } from '@homebudget/shared/schemas'
import { createClient } from '@/lib/supabase/server'
import { type ActionState, dbError, invalid, success, formBool, formStr } from './result'

const CARD_COLORS = ['lavender', 'sky', 'amber', 'teal', 'rose', 'peach', 'lime', 'periwinkle']

export async function createAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = accountInput.safeParse({
    householdId: formStr(fd, 'householdId'),
    name: formStr(fd, 'name'),
    accountType: formStr(fd, 'accountType'),
    institution: formStr(fd, 'institution'),
    openingBalance: formStr(fd, 'openingBalance'),
    openingBalanceDate: formStr(fd, 'openingBalanceDate'),
    includeInNetWorth: formBool(fd.get('includeInNetWorth')),
    color: formStr(fd, 'color'),
  })
  if (!parsed.success) return invalid(parsed.error)
  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.from('accounts').insert({
    household_id: v.householdId,
    name: v.name,
    account_type: v.accountType,
    institution: v.institution ?? null,
    opening_balance: v.openingBalance,
    opening_balance_date: v.openingBalanceDate,
    include_in_net_worth: v.includeInNetWorth,
    color: v.color ?? null,
  })
  if (error) return dbError(error)
  revalidatePath(`/h/${v.householdId}`, 'layout')
  return success(`Rekening ${v.name} ditambahkan.`)
}

export async function updateAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  const id = formStr(fd, 'accountId') ?? ''
  const name = (formStr(fd, 'name') ?? '').trim()
  if (!name) return { ok: false, errors: { name: 'Nama rekening wajib diisi' } }
  const supabase = await createClient()
  const { error } = await supabase
    .from('accounts')
    .update({
      name,
      institution: (formStr(fd, 'institution') ?? '').trim().slice(0, 60) || null,
      color: CARD_COLORS.includes(formStr(fd, 'color') ?? '') ? formStr(fd, 'color') : null,
      include_in_net_worth: formBool(fd.get('includeInNetWorth')),
      is_active: formBool(fd.get('isActive')),
    })
    .eq('id', id)
    .eq('household_id', hid)
  if (error) return dbError(error)
  revalidatePath(`/h/${hid}`, 'layout')
  return success('Rekening diperbarui.')
}

export async function adjustBalance(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = adjustBalanceInput.safeParse({
    householdId: formStr(fd, 'householdId'),
    accountId: formStr(fd, 'accountId'),
    actualBalance: formStr(fd, 'actualBalance'),
    asOf: formStr(fd, 'asOf'),
    note: formStr(fd, 'note'),
  })
  if (!parsed.success) return invalid(parsed.error)
  const v = parsed.data
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('post_balance_adjustment', {
    p_account_id: v.accountId,
    p_actual_balance: v.actualBalance,
    p_as_of: v.asOf,
    p_note: v.note ?? null,
  })
  if (error) return dbError(error)
  revalidatePath(`/h/${v.householdId}`, 'layout')
  return success(data ? 'Selisih saldo dicatat sebagai penyesuaian.' : 'Saldo sudah sesuai, tidak ada penyesuaian.')
}

/** Hanya rekening tanpa mutasi yang bisa dihapus (FK ledger_entries). Selebihnya dinonaktifkan. */
export async function deleteAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  const id = formStr(fd, 'accountId') ?? ''
  const supabase = await createClient()
  const { error } = await supabase.from('accounts').delete().eq('id', id).eq('household_id', hid)
  if (error) {
    if (error.code === '23503') return { ok: false, message: 'Rekening sudah punya mutasi sehingga tidak bisa dihapus. Nonaktifkan saja.' }
    return dbError(error)
  }
  revalidatePath(`/h/${hid}`, 'layout')
  redirect(`/h/${hid}/accounts`)
}
