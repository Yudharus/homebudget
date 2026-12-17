'use client'
import { useActionState } from 'react'
import { KeyRound, Lock, Mail, UserRound } from 'lucide-react'
import { Input } from '@/components/atoms/Input'
import { Field } from '@/components/molecules/Field'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'
import { FormStatus } from '@/components/molecules/FormStatus'
import { Turnstile } from './Turnstile'

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>
type Captcha = { siteKey: string; nonce?: string }

const err = (s: ActionState, k: string) => s.errors?.[k]

export function SignInForm({ action, next, captcha }: { action: Action; next?: string; captcha: Captcha }) {
  const [state, formAction] = useActionState(action, initialState)
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? '/'} />
      <Field label="Email atau username" htmlFor="email" error={err(state, 'email')}>
        <Input leadingIcon={Mail} id="email" name="email" type="text" inputMode="email" autoCapitalize="none" autoComplete="username" required aria-invalid={!!err(state, 'email') || undefined} />
      </Field>
      <Field label="Password" htmlFor="password" error={err(state, 'password')}>
        <Input leadingIcon={Lock} id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={!!err(state, 'password') || undefined} />
      </Field>
      <Turnstile {...captcha} />
      <FormStatus state={state} />
      <SubmitButton block size="lg" pendingText="Masuk…">Masuk</SubmitButton>
    </form>
  )
}

export function SignUpForm({ action, captcha }: { action: Action; captcha: Captcha }) {
  const [state, formAction] = useActionState(action, initialState)
  if (state.ok) return <FormStatus state={state} />
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <Field label="Nama" htmlFor="fullName" error={err(state, 'fullName')}>
        <Input leadingIcon={UserRound} id="fullName" name="fullName" autoComplete="name" required />
      </Field>
      <Field label="Email" htmlFor="email" error={err(state, 'email')}>
        <Input leadingIcon={Mail} id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password" hint="Minimal 8 karakter." error={err(state, 'password')}>
        <Input leadingIcon={Lock} id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Turnstile {...captcha} />
      <FormStatus state={state} />
      <SubmitButton block size="lg" pendingText="Mendaftar…">Buat akun</SubmitButton>
    </form>
  )
}

export function ResetForm({ action, captcha }: { action: Action; captcha: Captcha }) {
  const [state, formAction] = useActionState(action, initialState)
  if (state.ok) return <FormStatus state={state} />
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <Field label="Email" htmlFor="email" error={err(state, 'email')}>
        <Input leadingIcon={Mail} id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Turnstile {...captcha} />
      <FormStatus state={state} />
      <SubmitButton block size="lg" pendingText="Mengirim…">Kirim tautan reset</SubmitButton>
    </form>
  )
}

export function NewPasswordForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, initialState)
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <Field label="Password baru" htmlFor="password" hint="Minimal 8 karakter." error={err(state, 'password')}>
        <Input leadingIcon={Lock} id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field label="Ulangi password" htmlFor="confirm" error={err(state, 'confirm')}>
        <Input leadingIcon={KeyRound} id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <FormStatus state={state} />
      <SubmitButton block size="lg">Simpan password</SubmitButton>
    </form>
  )
}
