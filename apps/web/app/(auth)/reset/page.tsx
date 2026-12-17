import Link from 'next/link'
import { headers } from 'next/headers'
import { AuthLayout } from '@/components/templates/AuthLayout'
import { ResetForm } from '@/components/organisms/auth/AuthForms'
import { requestReset } from '@/lib/actions/auth'
import { TURNSTILE_SITE_KEY } from '@/lib/env'

export const metadata = { title: 'Reset password' }

export default async function ResetPage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <AuthLayout title="Reset password" subtitle="Kami kirim tautan untuk membuat password baru."
      footer={<Link href="/login" className="hover:underline">Kembali ke halaman masuk</Link>}>
      <ResetForm action={requestReset} captcha={{ siteKey: TURNSTILE_SITE_KEY, nonce }} />
    </AuthLayout>
  )
}
