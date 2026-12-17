import Link from 'next/link'
import { headers } from 'next/headers'
import { AuthLayout } from '@/components/templates/AuthLayout'
import { SignUpForm } from '@/components/organisms/auth/AuthForms'
import { signUp } from '@/lib/actions/auth'
import { TURNSTILE_SITE_KEY } from '@/lib/env'

export const metadata = { title: 'Daftar' }

export default async function RegisterPage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <AuthLayout title="Buat akun" subtitle="Satu household = satu akun login. Bisa dipakai bersama pasangan."
      footer={<>Sudah punya akun? <Link href="/login" className="font-semibold text-primary-ink hover:underline">Masuk</Link></>}>
      <SignUpForm action={signUp} captcha={{ siteKey: TURNSTILE_SITE_KEY, nonce }} />
    </AuthLayout>
  )
}
