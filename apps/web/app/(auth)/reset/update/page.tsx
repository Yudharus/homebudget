import { redirect } from 'next/navigation'
import { AuthLayout } from '@/components/templates/AuthLayout'
import { NewPasswordForm } from '@/components/organisms/auth/AuthForms'
import { updatePassword } from '@/lib/actions/auth'
import { getUserClaims } from '@/lib/supabase/server'

export const metadata = { title: 'Password baru' }

export default async function UpdatePasswordPage() {
  if (!(await getUserClaims())) redirect('/reset')
  return (
    <AuthLayout title="Password baru">
      <NewPasswordForm action={updatePassword} />
    </AuthLayout>
  )
}
