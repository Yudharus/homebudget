import type { PostgrestError } from '@supabase/supabase-js'
import { fieldErrors } from '@homebudget/shared/schemas'
import type { ZodError } from 'zod'

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string>; at?: number }
export const initialState: ActionState = { ok: false }

export const invalid = (err: ZodError): ActionState => ({
  ok: false,
  errors: fieldErrors(err),
  message: 'Periksa kembali isian yang ditandai.',
  at: Date.now(),
})
export const success = (message?: string): ActionState => ({ ok: true, message, at: Date.now() })

/** Pesan RPC sudah berbahasa Indonesia; error Postgres umum diterjemahkan di sini. */
export function dbError(error: PostgrestError | { message: string; code?: string }): ActionState {
  const code = 'code' in error ? error.code : undefined
  let message = error.message
  if (code === '23505') message = 'Nama tersebut sudah dipakai. Gunakan nama lain.'
  else if (code === '23503') message = 'Data ini masih dipakai oleh data lain, jadi tidak bisa dihapus. Arsipkan saja.'
  else if (code === '42501') message = 'Akses ditolak. Coba login ulang.'
  else if (code === 'PGRST301' || /JWT/i.test(message)) message = 'Sesi berakhir. Silakan login ulang.'
  return { ok: false, message, at: Date.now() }
}

export const formBool = (v: FormDataEntryValue | null) => v === 'on' || v === 'true'
export const formStr = (fd: FormData, k: string) => {
  const v = fd.get(k)
  return typeof v === 'string' ? v : undefined
}
