'use client'
import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatRupiah } from '@homebudget/shared/rupiah'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'
import { AmountField } from '@/components/molecules/AmountField'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { SegmentedTabs } from '@/components/molecules/SegmentedTabs'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { Alert } from '@/components/molecules/Alert'
import { ButtonLink } from '@/components/atoms/Button'
import { initialState, type ActionState } from '@/lib/actions/result'

type Kind = 'expense' | 'income' | 'transfer'
export type AccountOption = { id: string; name: string; balance: number }
export type CategoryGroup = { id: string; name: string; children: { id: string; name: string }[] }

function CategorySelect({ groups, error }: { groups: CategoryGroup[]; error?: string }) {
  return (
    <Field label="Kategori" htmlFor="categoryId" error={error}>
      <Select id="categoryId" name="categoryId" required defaultValue="" aria-invalid={!!error || undefined}>
        <option value="" disabled>Pilih kategori</option>
        {groups.map((g) =>
          g.children.length ? (
            <optgroup key={g.id} label={g.name}>
              <option value={g.id}>{g.name} (umum)</option>
              {g.children.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
            </optgroup>
          ) : (
            <option key={g.id} value={g.id}>{g.name}</option>
          ),
        )}
      </Select>
    </Field>
  )
}

/** Satu alur input: tab Spent / Income / Transfer. Field menyesuaikan jenis transaksi. */
export function TransactionForm({
  householdId,
  accounts,
  expenseCategories,
  incomeCategories,
  today,
  action,
  afterSave = 'back',
}: {
  householdId: string
  accounts: AccountOption[]
  expenseCategories: CategoryGroup[]
  incomeCategories: CategoryGroup[]
  today: string
  action: (s: ActionState, fd: FormData) => Promise<ActionState>
  afterSave?: 'back' | 'reset'
}) {
  const [kind, setKind] = useState<Kind>('expense')
  const [state, formAction] = useActionState(action, initialState)
  const [formKey, setFormKey] = useState(0)
  const router = useRouter()
  const handled = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!state.ok || handled.current === state.at) return
    handled.current = state.at
    if (afterSave === 'back') router.back()
    else setFormKey((k) => k + 1)
  }, [state, afterSave, router])

  if (accounts.length === 0) {
    return (
      <Alert tone="info" title="Belum ada rekening">
        <p>Tambahkan rekening atau dompet dulu agar transaksi bisa dicatat.</p>
        <ButtonLink href={`/h/${householdId}/accounts`} variant="secondary" size="sm" className="mt-3">Tambah rekening</ButtonLink>
      </Alert>
    )
  }
  const e = state.errors ?? {}
  const accountOpts = accounts.map((a) => (
    <option key={a.id} value={a.id}>{a.name} · {formatRupiah(a.balance)}</option>
  ))

  return (
    <div className="space-y-4">
      <SegmentedTabs<Kind>
        label="Jenis transaksi"
        value={kind}
        onChange={setKind}
        options={[{ value: 'expense', label: 'Spent' }, { value: 'income', label: 'Income' }, { value: 'transfer', label: 'Transfer' }]}
      />
      <form key={`${kind}-${formKey}`} action={formAction} className="space-y-4">
        <input type="hidden" name="householdId" value={householdId} />
        <input type="hidden" name="kind" value={kind} />
        <Field label="Nominal" htmlFor="amount" error={e.amount}>
          <AmountField id="amount" name="amount" large required autoFocus invalid={!!e.amount} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={kind === 'income' ? 'Masuk ke rekening' : kind === 'transfer' ? 'Dari rekening' : 'Bayar dari rekening'} htmlFor="accountId" error={e.accountId}>
            <Select id="accountId" name="accountId" required defaultValue={accounts[0]?.id}>{accountOpts}</Select>
          </Field>
          {kind === 'transfer' ? (
            <Field label="Ke rekening" htmlFor="toAccountId" error={e.toAccountId}>
              <Select id="toAccountId" name="toAccountId" required defaultValue={accounts[1]?.id ?? ''}>
                <option value="" disabled>Pilih rekening tujuan</option>
                {accountOpts}
              </Select>
            </Field>
          ) : (
            <CategorySelect groups={kind === 'income' ? incomeCategories : expenseCategories} error={e.categoryId} />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tanggal" htmlFor="date" error={e.date}>
            <Input id="date" name="date" type="date" required defaultValue={today} max="2100-12-31" />
          </Field>
          <Field label="Keterangan" htmlFor="description" hint="Opsional." error={e.description}>
            <Input id="description" name="description" maxLength={140} placeholder={kind === 'income' ? 'Gaji Desember' : kind === 'transfer' ? 'Tarik tunai' : 'Bayar Wi-Fi'} />
          </Field>
        </div>
        <Field label="Catatan" htmlFor="note" hint="Opsional." error={e.note}>
          <Input id="note" name="note" maxLength={500} />
        </Field>
        {kind === 'transfer' && (
          <p className="text-caption text-ink-subtle">Transfer antar rekening sendiri tidak mengubah total saldo dan tidak dihitung sebagai pengeluaran.</p>
        )}
        <FormStatus state={state} />
        <SubmitButton block size="lg">Simpan transaksi</SubmitButton>
      </form>
    </div>
  )
}
