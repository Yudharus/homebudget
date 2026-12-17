import { EyeOff, Wallet } from 'lucide-react'
import { todayIn } from '@homebudget/shared/dates'
import { Money } from '@/components/atoms/Money'
import { Alert } from '@/components/molecules/Alert'
import { EmptyState } from '@/components/molecules/EmptyState'
import { SectionHeader } from '@/components/molecules/SectionHeader'
import { AccountCarousel } from '@/components/organisms/accounts/AccountCarousel'
import { AddAccountSheet } from '@/components/organisms/accounts/AccountForms'
import { createAccount } from '@/lib/actions/accounts'
import { getAccounts, getHousehold, getTotals } from '@/lib/data'
import { matchInstitution } from '@/lib/institution-brands'

export const metadata = { title: 'Accounts' }

export default async function AccountsPage({ params, searchParams }: { params: Promise<{ hid: string }>; searchParams: Promise<{ welcome?: string }> }) {
  const { hid } = await params
  const { welcome } = await searchParams
  const [household, accounts, totals] = await Promise.all([getHousehold(hid), getAccounts(hid), getTotals(hid)])
  const active = accounts.filter((a) => a.is_active)
  const inactive = accounts.filter((a) => !a.is_active)
  const today = todayIn(household.timezone)
  const customInstitutions = [...new Set(accounts.map((a) => a.institution).filter((i): i is string => !!i && !matchInstitution(i)))]
  return (
    <div className="space-y-6">
      <SectionHeader as="h1" icon={<Wallet />} iconClass="text-cat-lavender" title="Rekening & dompet" description="Saldo dihitung dari saldo awal + semua mutasi yang tidak dibatalkan."
        action={<AddAccountSheet householdId={hid} today={today} action={createAccount} defaultOpen={welcome === '1' && accounts.length === 0} customInstitutions={customInstitutions} />} />
      {welcome === '1' && (
        <Alert tone="success" title={`${household.name} siap dipakai`}>
          Kategori bawaan sudah dibuat. Langkah berikutnya: tambahkan rekening beserta saldo awalnya.
        </Alert>
      )}
      <div className="rounded-lg surface p-5">
        <p className="overline-label">Total saldo rekening aktif</p>
        <Money value={totals.totalBalance} direction={totals.totalBalance < 0 ? 'auto' : 'neutral'} className="text-display" />
      </div>
      {active.length ? (
        <AccountCarousel hid={hid} accounts={active} />
      ) : (
        <EmptyState icon={<Wallet size={26} />} iconClass="bg-cat-lavender-subtle text-cat-lavender" title="Belum ada rekening">Contoh: BCA Suami, BCA Istri, Mandiri, GoPay, dan uang tunai.</EmptyState>
      )}
      {inactive.length > 0 && (
        <section className="space-y-3">
          <SectionHeader icon={<EyeOff />} title="Nonaktif" as="h3" />
          <AccountCarousel hid={hid} accounts={inactive} />
        </section>
      )}
    </div>
  )
}
