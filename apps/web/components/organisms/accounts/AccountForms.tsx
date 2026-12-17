'use client'
import { useActionState, useEffect, useState } from 'react'
import { CalendarDays, PenLine, Plus, StickyNote } from 'lucide-react'
import { accountTypeLabel } from '@homebudget/shared/labels'
import { formatRupiah } from '@homebudget/shared/rupiah'
import { Button } from '@/components/atoms/Button'
import { Checkbox } from '@/components/atoms/Checkbox'
import { Input } from '@/components/atoms/Input'
import { Dropdown } from '@/components/molecules/Dropdown'
import { accountIcons } from '@/lib/account-icons'
import { iconEl } from '@/lib/category-icons'
import type { AccountType } from '@homebudget/shared/types'
import { AmountField } from '@/components/molecules/AmountField'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { Sheet } from '@/components/molecules/Sheet'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'
import { InstitutionPicker } from './InstitutionPicker'

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>


export function AddAccountSheet({ householdId, today, action, defaultOpen = false, customInstitutions = [] }: { householdId: string; today: string; action: Action; defaultOpen?: boolean; customInstitutions?: string[] }) {
  const [open, setOpen] = useState(defaultOpen)
  const [accountType, setAccountType] = useState<AccountType>('bank')
  const [state, formAction] = useActionState(action, initialState)
  const [key, setKey] = useState(0)
  useEffect(() => { if (state.ok) { setOpen(false); setKey((k) => k + 1); setAccountType('bank') } }, [state])
  const e = state.errors ?? {}
  return (
    <Sheet open={open} onOpenChange={setOpen} title="Tambah rekening" description="Saldo awal dicatat per tanggal tertentu. Transaksi sebelum tanggal itu ditolak agar saldo tidak terhitung ganda."
      trigger={<Button size="sm"><Plus aria-hidden size={18} /> Rekening</Button>}>
      <form key={key} action={formAction} className="space-y-4">
        <input type="hidden" name="householdId" value={householdId} />
        <Field label="Nama rekening" htmlFor="acc-name" hint="Contoh: BCA Suami, Cash, GoPay" error={e.name}>
          <Input leadingIcon={PenLine} id="acc-name" name="name" required maxLength={60} />
        </Field>
        <InstitutionPicker id="acc-inst" customInstitutions={customInstitutions} error={e.institution}
          onKindChange={(k) => setAccountType((t) => (t === 'credit_card' && k === 'bank' ? t : k))} />
        <Field label="Jenis" htmlFor="acc-type" error={e.accountType}>
          <Dropdown id="acc-type" name="accountType" label="Jenis rekening" value={accountType} onValueChange={(v) => setAccountType(v as AccountType)}
            options={(Object.keys(accountTypeLabel) as AccountType[]).map((v) => ({ value: v, label: accountTypeLabel[v], icon: iconEl(accountIcons[v]) }))} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Saldo awal" htmlFor="acc-open" error={e.openingBalance}>
            <AmountField id="acc-open" name="openingBalance" allowNegative invalid={!!e.openingBalance} />
          </Field>
          <Field label="Per tanggal" htmlFor="acc-date" error={e.openingBalanceDate}>
            <Input leadingIcon={CalendarDays} id="acc-date" name="openingBalanceDate" type="date" required defaultValue={today} />
          </Field>
        </div>
        <Checkbox name="includeInNetWorth" defaultChecked label="Hitung di Net Worth" hint="Kartu kredit bersaldo negatif dihitung sebagai kewajiban." />
        <FormStatus state={state.ok ? initialState : state} />
        <SubmitButton block>Simpan rekening</SubmitButton>
      </form>
    </Sheet>
  )
}

export function AccountSettingsForm({ householdId, account, action, deleteAction, customInstitutions = [] }: {
  householdId: string
  account: { id: string; name: string; institution: string | null; color?: string | null; is_active: boolean; include_in_net_worth: boolean }
  customInstitutions?: string[]
  action: Action
  deleteAction: Action
}) {
  const [state, formAction] = useActionState(action, initialState)
  const [delState, delAction] = useActionState(deleteAction, initialState)
  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="householdId" value={householdId} />
        <input type="hidden" name="accountId" value={account.id} />
        <Field label="Nama" htmlFor="set-name" error={state.errors?.name}>
          <Input leadingIcon={PenLine} id="set-name" name="name" defaultValue={account.name} required maxLength={60} />
        </Field>
        <InstitutionPicker id="set-inst" defaultInstitution={account.institution} defaultColor={account.color} customInstitutions={customInstitutions} />
        <Checkbox name="isActive" defaultChecked={account.is_active} label="Rekening aktif" hint="Rekening nonaktif tidak bisa dipakai untuk transaksi baru, riwayatnya tetap ada." />
        <Checkbox name="includeInNetWorth" defaultChecked={account.include_in_net_worth} label="Hitung di Net Worth" />
        <FormStatus state={state} />
        <SubmitButton variant="secondary">Simpan perubahan</SubmitButton>
      </form>
      <form action={delAction} className="border-t border-line pt-4">
        <input type="hidden" name="householdId" value={householdId} />
        <input type="hidden" name="accountId" value={account.id} />
        <p className="mb-3 text-body-sm text-ink-muted">Hapus hanya bisa untuk rekening yang belum punya mutasi.</p>
        <FormStatus state={delState} />
        <div className="mt-3"><SubmitButton variant="danger" size="sm" pendingText="Menghapus…">Hapus rekening</SubmitButton></div>
      </form>
    </div>
  )
}

export function AdjustBalanceForm({ householdId, accountId, currentBalance, today, action }: { householdId: string; accountId: string; currentBalance: number; today: string; action: Action }) {
  const [state, formAction] = useActionState(action, initialState)
  const e = state.errors ?? {}
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="householdId" value={householdId} />
      <input type="hidden" name="accountId" value={accountId} />
      <p className="text-body-sm text-ink-muted">
        Saldo di aplikasi: <span className="tabular text-ink">{formatRupiah(currentBalance)}</span>. Masukkan saldo sebenarnya (mis. dari m-banking); selisihnya dicatat sebagai transaksi penyesuaian.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Saldo sebenarnya" htmlFor="adj-bal" error={e.actualBalance}>
          <AmountField id="adj-bal" name="actualBalance" allowNegative required defaultValue={currentBalance} invalid={!!e.actualBalance} />
        </Field>
        <Field label="Per tanggal" htmlFor="adj-date" error={e.asOf}>
          <Input leadingIcon={CalendarDays} id="adj-date" name="asOf" type="date" required defaultValue={today} />
        </Field>
      </div>
      <Field label="Catatan" htmlFor="adj-note" hint="Opsional.">
        <Input leadingIcon={StickyNote} id="adj-note" name="note" maxLength={200} />
      </Field>
      <FormStatus state={state} />
      <SubmitButton variant="secondary">Rekonsiliasi saldo</SubmitButton>
    </form>
  )
}
