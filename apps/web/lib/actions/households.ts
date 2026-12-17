'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { householdInput, householdSettingsInput } from '@homebudget/shared/schemas'
import { createClient } from '@/lib/supabase/server'
import { type ActionState, dbError, invalid, success, formStr } from './result'

export async function createHousehold(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = householdInput.safeParse({ name: formStr(fd, 'name'), displayName: formStr(fd, 'displayName') })
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { data: hid, error } = await supabase.rpc('create_household', {
    p_name: parsed.data.name,
    p_display_name: parsed.data.displayName ?? null,
  })
  if (error) return dbError(error)
  await supabase.rpc('ensure_current_period', { p_household_id: hid })
  redirect(`/h/${hid}/accounts?welcome=1`)
}

export async function updateHouseholdSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = householdSettingsInput.safeParse({
    householdId: formStr(fd, 'householdId'),
    name: formStr(fd, 'name'),
    periodStartDay: formStr(fd, 'periodStartDay'),
    timezone: formStr(fd, 'timezone'),
  })
  if (!parsed.success) return invalid(parsed.error)
  const { householdId, name, periodStartDay, timezone } = parsed.data
  const supabase = await createClient()
  const { error } = await supabase
    .from('households')
    .update({ name, period_start_day: periodStartDay, timezone })
    .eq('id', householdId)
  if (error) return dbError(error)
  revalidatePath(`/h/${householdId}`, 'layout')
  return success('Pengaturan household disimpan. Tanggal mulai baru berlaku mulai periode berikutnya.')
}

export async function updateDisplayName(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  const name = (formStr(fd, 'displayName') ?? '').trim().slice(0, 60)
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const uid = claims?.claims.sub
  if (!uid) return { ok: false, message: 'Sesi berakhir. Silakan login ulang.' }
  // household_members tidak punya policy update; nama tampilan disimpan di profil.
  const { error } = await supabase.from('profiles').update({ full_name: name || null }).eq('id', uid)
  if (error) return dbError(error)
  revalidatePath(`/h/${hid}`, 'layout')
  return success('Nama profil disimpan.')
}
