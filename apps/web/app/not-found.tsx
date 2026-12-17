import { ButtonLink } from '@/components/atoms/Button'
import { AuthLayout } from '@/components/templates/AuthLayout'

export default function NotFound() {
  return (
    <AuthLayout title="Halaman tidak ditemukan" subtitle="Halaman ini tidak ada, atau bukan milik household Anda.">
      <ButtonLink href="/" block>Kembali ke Home</ButtonLink>
    </AuthLayout>
  )
}
