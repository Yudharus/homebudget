import { redirect } from 'next/navigation'
import { AuthLayout } from '@/components/templates/AuthLayout'
import { CreateHouseholdForm } from '@/components/organisms/onboarding/CreateHouseholdForm'
import { createHousehold } from '@/lib/actions/households'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Buat household' }

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!claims) redirect('/login')
  const { data: existing } = await supabase.from('household_members').select('household_id').eq('user_id', claims.claims.sub).limit(1)
  if (existing?.length) redirect(`/h/${existing[0].household_id}`)
  const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', claims.claims.sub).maybeSingle()
  return (
    <AuthLayout title="Buat household" subtitle="Household menyimpan rekening, anggaran, dan transaksi keluarga Anda. Kategori bawaan akan dibuat otomatis dan bisa diubah kapan saja.">
      <CreateHouseholdForm action={createHousehold} defaultDisplayName={profile?.full_name ?? undefined} />
    </AuthLayout>
  )
}
