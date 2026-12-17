'use client'
import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatRupiah } from '@homebudget/shared/rupiah'
import { Input } from '@/components/atoms/Input'
import { AmountField } from '@/components/molecules/AmountField'
import { Dropdown, type DropdownOption } from '@/components/molecules/Dropdown'
import { accountIcons } from '@/lib/account-icons'
import { CATEGORY_ICONS, iconEl } from '@/lib/category-icons'
import { colorClass, type CategoryColor } from '@/lib/category-colors'
import type { AccountType } from '@homebudget/shared/types'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarDays, FileText, StickyNote } from 'lucide-react'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { SegmentedTabs } from '@/components/molecules/SegmentedTabs'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { Alert } from '@/components/molecules/Alert'
import { ButtonLink } from '@/components/atoms/Button'
import { initialState, type ActionState } from '@/lib/actions/result'

type Kind = 'expense' | 'income' | 'transfer'
export type AccountOption = { id: string; name: string; type: AccountType; balance: number }
export type CategoryGroup = { id: string; name: string; icon: string; color: CategoryColor; children: { id: string; name: string; icon: string; color: CategoryColor }[] }

/** Opsi kategori berkelompok: induk lalu subkategorinya (menjorok). */
export function categoryDropdownOptions(groups: CategoryGroup[]): DropdownOption[] {
  return groups.flatMap((g) => [
    { value: g.id, label: g.name, icon: iconEl(CATEGORY_ICONS[g.icon], colorClass[g.color].text) },
    ...g.children.map((c) => ({ value: c.id, label: c.name, icon: iconEl(CATEGORY_ICONS[c.icon], colorClass[c.color].text), keywords: g.name, indent: true })),
  ])
}

function CategorySelect({ groups, error }: { groups: CategoryGroup[]; error?: string }) {
  return (
    <Field label="Kategori" htmlFor="categoryId" error={error}>
      <Dropdown id="categoryId" name="categoryId" label="Pilih kategori" placeholder="Pilih kategori" searchPlaceholder="Cari kategori"
        options={categoryDropdownOptions(groups)} invalid={!!error} />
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
  const accountOpts: DropdownOption[] = accounts.map((a) => ({ value: a.id, label: a.name, icon: iconEl(accountIcons[a.type]), meta: formatRupiah(a.balance) }))

  return (
    <div className="space-y-4">
      <SegmentedTabs<Kind>
        label="Jenis transaksi"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'expense', label: 'Spent', icon: <ArrowUpRight aria-hidden />, activeClass: 'bg-expense-subtle text-expense' },
          { value: 'income', label: 'Income', icon: <ArrowDownLeft aria-hidden />, activeClass: 'bg-primary-subtle text-income' },
          { value: 'transfer', label: 'Transfer', icon: <ArrowLeftRight aria-hidden />, activeClass: 'bg-cat-sky-subtle text-cat-sky' },
        ]}
      />
      <form key={`${kind}-${formKey}`} action={formAction} className="space-y-4">
        <input type="hidden" name="householdId" value={householdId} />
        <input type="hidden" name="kind" value={kind} />
        <Field label="Nominal" htmlFor="amount" error={e.amount}>
          <AmountField id="amount" name="amount" large required autoFocus invalid={!!e.amount} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={kind === 'income' ? 'Masuk ke rekening' : kind === 'transfer' ? 'Dari rekening' : 'Bayar dari rekening'} htmlFor="accountId" error={e.accountId}>
            <Dropdown id="accountId" name="accountId" label="Pilih rekening" searchPlaceholder="Cari rekening" options={accountOpts} defaultValue={accounts[0]?.id} invalid={!!e.accountId} />
          </Field>
          {kind === 'transfer' ? (
            <Field label="Ke rekening" htmlFor="toAccountId" error={e.toAccountId}>
              <Dropdown id="toAccountId" name="toAccountId" label="Rekening tujuan" placeholder="Pilih rekening tujuan" searchPlaceholder="Cari rekening"
                options={accountOpts} defaultValue={accounts[1]?.id} invalid={!!e.toAccountId} />
            </Field>
          ) : (
            <CategorySelect groups={kind === 'income' ? incomeCategories : expenseCategories} error={e.categoryId} />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tanggal" htmlFor="date" error={e.date}>
            <Input leadingIcon={CalendarDays} id="date" name="date" type="date" required defaultValue={today} max="2100-12-31" />
          </Field>
          <Field label="Keterangan" htmlFor="description" hint="Opsional." error={e.description}>
            <Input leadingIcon={FileText} id="description" name="description" maxLength={140} placeholder={kind === 'income' ? 'Gaji Desember' : kind === 'transfer' ? 'Tarik tunai' : 'Bayar Wi-Fi'} />
          </Field>
        </div>
        <Field label="Catatan" htmlFor="note" hint="Opsional." error={e.note}>
          <Input leadingIcon={StickyNote} id="note" name="note" maxLength={500} />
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
