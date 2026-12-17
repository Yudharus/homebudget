import Link from 'next/link'
import { headers } from 'next/headers'
import { AuthLayout } from '@/components/templates/AuthLayout'
import { SignInForm } from '@/components/organisms/auth/AuthForms'
import { Alert } from '@/components/molecules/Alert'
import { signIn } from '@/lib/actions/auth'
import { TURNSTILE_SITE_KEY } from '@/lib/env'

export const metadata = { title: 'Masuk' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <AuthLayout title="Masuk" subtitle="Satu akun untuk seluruh keuangan rumah tangga."
      footer={<>Belum punya akun? <Link href="/register" className="font-semibold text-primary-ink hover:underline">Daftar</Link></>}>
      {error && <Alert tone="danger" className="mb-4">Tautan tidak valid atau sudah kedaluwarsa. Silakan coba lagi.</Alert>}
      <SignInForm action={signIn} next={next} captcha={{ siteKey: TURNSTILE_SITE_KEY, nonce }} />
      <p className="mt-4 text-center text-body-sm">
        <Link href="/reset" className="text-ink-muted hover:text-ink hover:underline">Lupa password?</Link>
      </p>
    </AuthLayout>
  )
}
