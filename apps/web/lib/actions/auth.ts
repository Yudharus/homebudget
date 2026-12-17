'use server'
import { redirect } from 'next/navigation'
import { newPasswordInput, resetInput, signInInput, signUpInput } from '@homebudget/shared/schemas'
import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/env'
import { type ActionState, invalid, formStr } from './result'

const captcha = (fd: FormData) => formStr(fd, 'cf-turnstile-response') || undefined
const safeNext = (n?: string) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/')

export async function signIn(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = signInInput.safeParse({ email: formStr(fd, 'email'), password: formStr(fd, 'password') })
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ ...parsed.data, options: { captchaToken: captcha(fd) } })
  if (error) {
    const msg = /invalid login/i.test(error.message) ? 'Email atau password salah.'
      : /not confirmed/i.test(error.message) ? 'Email belum dikonfirmasi. Cek kotak masuk Anda.'
      : /captcha/i.test(error.message) ? 'Verifikasi CAPTCHA gagal. Coba lagi.'
      : error.message
    return { ok: false, message: msg, at: Date.now() }
  }
  redirect(safeNext(formStr(fd, 'next')))
}

export async function signUp(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = signUpInput.safeParse({ fullName: formStr(fd, 'fullName'), email: formStr(fd, 'email'), password: formStr(fd, 'password') })
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${SITE_URL}/auth/confirm?next=/onboarding`,
      captchaToken: captcha(fd),
    },
  })
  if (error) return { ok: false, message: /already registered/i.test(error.message) ? 'Email sudah terdaftar. Silakan login.' : error.message, at: Date.now() }
  if (data.session) redirect('/onboarding')
  return { ok: true, message: 'Akun dibuat. Cek email Anda untuk konfirmasi, lalu login.', at: Date.now() }
}

export async function requestReset(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = resetInput.safeParse({ email: formStr(fd, 'email') })
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${SITE_URL}/auth/confirm?next=/reset/update`,
    captchaToken: captcha(fd),
  })
  // Selalu sukses agar tidak membocorkan email mana yang terdaftar.
  return { ok: true, message: 'Jika email terdaftar, tautan reset password sudah dikirim.', at: Date.now() }
}

export async function updatePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = newPasswordInput.safeParse({ password: formStr(fd, 'password'), confirm: formStr(fd, 'confirm') })
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { ok: false, message: error.message, at: Date.now() }
  redirect('/')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
