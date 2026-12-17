'use server'
import { revalidatePath } from 'next/cache'
import { categoryInput } from '@homebudget/shared/schemas'
import { createClient } from '@/lib/supabase/server'
import { type ActionState, dbError, invalid, success, formBool, formStr } from './result'

export async function createCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = categoryInput.safeParse({
    householdId: formStr(fd, 'householdId'),
    name: formStr(fd, 'name'),
    kind: formStr(fd, 'kind'),
    parentId: formStr(fd, 'parentId'),
    isEssential: formBool(fd.get('isEssential')),
    icon: formStr(fd, 'icon'),
    color: formStr(fd, 'color'),
  })
  if (!parsed.success) return invalid(parsed.error)
  const v = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.from('categories').insert({
    household_id: v.householdId,
    name: v.name,
    kind: v.kind,
    parent_id: v.parentId ?? null,
    is_essential: v.parentId ? false : v.isEssential,
    icon: v.icon ?? null,
    color: v.parentId ? null : (v.color ?? null),
  })
  if (error) return dbError(error)
  revalidatePath(`/h/${v.householdId}`, 'layout')
  return success(`Kategori ${v.name} ditambahkan.`)
}

export async function updateCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  const id = formStr(fd, 'categoryId') ?? ''
  const op = formStr(fd, 'op')
  const supabase = await createClient()
  let patch: Record<string, unknown>
  if (op === 'rename') {
    const name = (formStr(fd, 'name') ?? '').trim()
    if (!name || name.length > 60) return { ok: false, message: 'Nama kategori 1–60 karakter.', at: Date.now() }
    const icon = formStr(fd, 'icon')
    const color = formStr(fd, 'color')
    patch = { name }
    if (icon && /^[a-z0-9]{1,30}$/.test(icon)) patch.icon = icon
    if (color && /^[a-z]{1,20}$/.test(color)) patch.color = color
  } else if (op === 'archive') patch = { is_archived: true }
  else if (op === 'unarchive') patch = { is_archived: false }
  else if (op === 'essential') patch = { is_essential: formBool(fd.get('value')) }
  else return { ok: false, message: 'Operasi tidak dikenal.' }
  const { error } = await supabase.from('categories').update(patch).eq('id', id).eq('household_id', hid)
  if (error) return dbError(error)
  revalidatePath(`/h/${hid}`, 'layout')
  return success(op === 'rename' ? 'Nama kategori diperbarui.' : op === 'archive' ? 'Kategori diarsipkan.' : op === 'unarchive' ? 'Kategori diaktifkan kembali.' : 'Kategori diperbarui.')
}

/** Kategori yang sudah dipakai transaksi tidak bisa dihapus (FK), sehingga ditawarkan arsip. */
export async function deleteCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  const hid = formStr(fd, 'householdId') ?? ''
  const id = formStr(fd, 'categoryId') ?? ''
  const supabase = await createClient()
  const { error } = await supabase.from('categories').delete().eq('id', id).eq('household_id', hid)
  if (error) {
    if (error.code === '23503') return { ok: false, message: 'Kategori sudah dipakai (transaksi, subkategori, atau anggaran). Arsipkan saja.', at: Date.now() }
    return dbError(error)
  }
  revalidatePath(`/h/${hid}`, 'layout')
  return success('Kategori dihapus.')
}
