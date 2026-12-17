import { Home, LogOut, Settings, ShieldCheck, UserRound } from 'lucide-react'
import { Button } from '@/components/atoms/Button'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { HouseholdSettingsForm, ProfileForm } from '@/components/organisms/settings/SettingsForms'
import { ThemeSwitch } from '@/components/molecules/ThemeToggle'
import { Palette } from 'lucide-react'
import { signOut } from '@/lib/actions/auth'
import { updateDisplayName, updateHouseholdSettings } from '@/lib/actions/households'
import { getHousehold, getMember } from '@/lib/data'

export const metadata = { title: 'Settings' }

export default async function SettingsPage({ params }: { params: Promise<{ hid: string }> }) {
  const { hid } = await params
  const [household, member] = await Promise.all([getHousehold(hid), getMember(hid)])
  const card = 'rounded-lg border border-line bg-bg-100 p-5 space-y-4'
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SectionHeader as="h1" icon={<Settings />} iconClass="text-primary-ink" title="Pengaturan" />
      <section className={card}>
        <h2 className="flex items-center gap-2 text-h3"><Home aria-hidden size={18} className="text-cat-lavender" /> Household</h2>
        <HouseholdSettingsForm household={household} action={updateHouseholdSettings} />
      </section>
      <section className={card}>
        <h2 className="flex items-center gap-2 text-h3"><Palette aria-hidden size={18} className="text-cat-amber" /> Tampilan</h2>
        <p className="text-body-sm text-ink-muted">Pilihan tema disimpan di perangkat ini.</p>
        <ThemeSwitch />
      </section>
      <section className={card}>
        <h2 className="flex items-center gap-2 text-h3"><UserRound aria-hidden size={18} className="text-cat-rose" /> Profil</h2>
        <p className="text-body-sm text-ink-muted">Masuk sebagai <span className="text-ink">{member.email}</span>. Satu household dipakai oleh satu akun login (tanpa undangan dan tanpa peran).</p>
        <ProfileForm householdId={hid} displayName={member.displayName ?? ''} action={updateDisplayName} />
      </section>
      <section className={card}>
        <h2 className="flex items-center gap-2 text-h3"><ShieldCheck aria-hidden size={18} className="text-cat-teal" /> Sesi</h2>
        <form action={signOut}>
          <Button type="submit" variant="secondary"><LogOut aria-hidden size={18} /> Keluar</Button>
        </form>
      </section>
    </div>
  )
}
