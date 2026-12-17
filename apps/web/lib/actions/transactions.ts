'use server'
import { revalidatePath } from 'next/cache'
import { transactionInput, voidInput } from '@homebudget/shared/schemas'
import { createClient } from '@/lib/supabase/server'
import { type ActionState, dbError, invalid, success, formStr } from './result'

/** Membungkus RPC post_transaction: validasi Zod → RPC → revalidate. Logika uang ada di Postgres. */
export async function addTransaction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = transactionInput.safeParse({
    kind: formStr(fd, 'kind'),
    householdId: formStr(fd, 'householdId'),
    amount: formStr(fd, 'amount'),
    date: formStr(fd, 'date'),
    accountId: formStr(fd, 'accountId'),
    categoryId: formStr(fd, 'categoryId') || undefined,
    toAccountId: formStr(fd, 'toAccountId') || undefined,
    description: formStr(fd, 'description'),
    note: formStr(fd, 'note'),
  })
  if (!parsed.success) return invalid(parsed.error)
  const input = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.rpc('post_transaction', {
    p_household_id: input.householdId,
    p_type: input.kind,
    p_amount: input.amount,
    p_transaction_date: input.date,
    p_account_id: input.accountId,
    p_category_id: input.kind === 'transfer' ? null : input.categoryId,
    p_to_account_id: input.kind === 'transfer' ? input.toAccountId : null,
    p_description: input.description ?? null,
    p_note: input.note ?? null,
  })
  if (error) return dbError(error)
  revalidatePath(`/h/${input.householdId}`, 'layout')
  const label = input.kind === 'income' ? 'Pemasukan' : input.kind === 'expense' ? 'Pengeluaran' : 'Transfer'
  return success(`${label} tersimpan.`)
}

/** Transaksi tidak pernah dihapus: dibatalkan (void) dengan alasan, jejak audit tetap utuh. */
export async function voidTransaction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = voidInput.safeParse({
    householdId: formStr(fd, 'householdId'),
    transactionId: formStr(fd, 'transactionId'),
    reason: formStr(fd, 'reason'),
  })
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.rpc('void_transaction', { p_transaction_id: parsed.data.transactionId, p_reason: parsed.data.reason })
  if (error) return dbError(error)
  revalidatePath(`/h/${parsed.data.householdId}`, 'layout')
  return success('Transaksi dibatalkan.')
}
