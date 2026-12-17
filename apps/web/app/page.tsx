import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function Root() {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!claims) redirect('/login')
  const { data } = await supabase
    .from('household_members')
    .select('household_id, joined_at')
    .eq('user_id', claims.claims.sub)
    .order('joined_at')
    .limit(1)
  if (!data?.length) redirect('/onboarding')
  redirect(`/h/${data[0].household_id}`)
}
