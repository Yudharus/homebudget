import { AppShell } from '@/components/templates/AppShell'
import { SideNav } from '@/components/organisms/navigation/SideNav'
import { BottomNav } from '@/components/organisms/navigation/BottomNav'
import { TopBar } from '@/components/organisms/navigation/TopBar'
import { getCurrentPeriod, getHousehold, getMember } from '@/lib/data'

export default async function HouseholdLayout({ children, modal, params }: {
  children: React.ReactNode
  modal: React.ReactNode
  params: Promise<{ hid: string }>
}) {
  const { hid } = await params
  const [household, member, period] = await Promise.all([getHousehold(hid), getMember(hid), getCurrentPeriod(hid)])
  return (
    <AppShell
      sideNav={<SideNav hid={hid} householdName={household.name} />}
      topBar={<TopBar hid={hid} householdName={household.name} periodStart={period?.start_date} userName={member.displayName ?? household.name} />}
      bottomNav={<BottomNav hid={hid} />}
    >
      {children}
      {modal}
    </AppShell>
  )
}
