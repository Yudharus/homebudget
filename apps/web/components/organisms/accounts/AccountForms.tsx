'use client'
import { useActionState, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { accountTypeLabel } from '@homebudget/shared/labels'
import { formatRupiah } from '@homebudget/shared/rupiah'
import { Button } from '@/components/atoms/Button'
import { Checkbox } from '@/components/atoms/Checkbox'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'
import { AmountField } from '@/components/molecules/AmountField'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { Sheet } from '@/components/molecules/Sheet'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>

const INSTITUTIONS = ['BCA', 'Mandiri', 'BRI', 'BNI', 'Jago', 'SeaBank', 'Wise', 'GoPay', 'OVO', 'DANA', 'ShopeePay']

export function AddAccountSheet({ householdId, today, action, defaultOpen = false }: { householdId: string; today: string; action: Action; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const [state, formAction] = useActionState(action, initialState)
  const [key, setKey] = useState(0)
  useEffect(() => { if (state.ok) { setOpen(false); setKey((k) => k + 1) } }, [state])
  const e = state.errors ?? {}
  return (
    <Sheet open={open} onOpenChange={setOpen} title="Tambah rekening" description="Saldo awal dicatat per tanggal tertentu. Transaksi sebelum tanggal itu ditolak agar saldo tidak terhitung ganda."
      trigger={<Button size="sm"><Plus aria-hidden size={18} /> Rekening</Button>}>
      <form key={key} action={formAction} className="space-y-4">
        <input type="hidden" name="householdId" value={householdId} />
        <Field label="Nama rekening" htmlFor="acc-name" hint="Contoh: BCA Suami, Cash, GoPay" error={e.name}>
          <Input id="acc-name" name="name" required maxLength={60} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jenis" htmlFor="acc-type" error={e.accountType}>
            <Select id="acc-type" name="accountType" defaultValue="bank">
              {Object.entries(accountTypeLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Institusi" htmlFor="acc-inst" hint="Opsional." error={e.institution}>
            <Input id="acc-inst" name="institution" list="institutions" maxLength={60} />
            <datalist id="institutions">{INSTITUTIONS.map((i) => <option key={i} value={i} />)}</datalist>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Saldo awal" htmlFor="acc-open" error={e.openingBalance}>
            <AmountField id="acc-open" name="openingBalance" allowNegative invalid={!!e.openingBalance} />
          </Field>
          <Field label="Per tanggal" htmlFor="acc-date" error={e.openingBalanceDate}>
            <Input id="acc-date" name="openingBalanceDate" type="date" required defaultValue={today} />
          </Field>
        </div>
        <Checkbox name="includeInNetWorth" defaultChecked label="Hitung di Net Worth" hint="Kartu kredit bersaldo negatif dihitung sebagai kewajiban." />
        <FormStatus state={state.ok ? initialState : state} />
        <SubmitButton block>Simpan rekening</SubmitButton>
      </form>
    </Sheet>
  )
}

export function AccountSettingsForm({ householdId, account, action, deleteAction }: {
  householdId: string
  account: { id: string; name: string; institution: string | null; is_active: boolean; include_in_net_worth: boolean }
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
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama" htmlFor="set-name" error={state.errors?.name}>
            <Input id="set-name" name="name" defaultValue={account.name} required maxLength={60} />
          </Field>
          <Field label="Institusi" htmlFor="set-inst">
            <Input id="set-inst" name="institution" defaultValue={account.institution ?? ''} maxLength={60} />
          </Field>
        </div>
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
          <Input id="adj-date" name="asOf" type="date" required defaultValue={today} />
        </Field>
      </div>
      <Field label="Catatan" htmlFor="adj-note" hint="Opsional.">
        <Input id="adj-note" name="note" maxLength={200} />
      </Field>
      <FormStatus state={state} />
      <SubmitButton variant="secondary">Rekonsiliasi saldo</SubmitButton>
    </form>
  )
}
