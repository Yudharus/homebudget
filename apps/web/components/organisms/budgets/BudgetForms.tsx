'use client'
import { useActionState, useEffect, useState } from 'react'
import { CalendarDays, Coins, Hash, Percent, Plus, Scale, type LucideIcon } from 'lucide-react'
import { allocationMethodLabel } from '@homebudget/shared/labels'
import { formatRupiah } from '@homebudget/shared/rupiah'
import type { AllocationMethod } from '@homebudget/shared/types'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'
import { Dropdown } from '@/components/molecules/Dropdown'
import { CATEGORY_ICONS, iconEl } from '@/lib/category-icons'
import { colorClass, type CategoryColor } from '@/lib/category-colors'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { Sheet } from '@/components/molecules/Sheet'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>
export type RuleView = { id: string; categoryName: string; method: AllocationMethod; value: number | null; priority: number; effectiveFrom: string; effectiveTo: string | null }

const methodIcon: Record<AllocationMethod, LucideIcon> = { percentage: Percent, fixed: Coins, remainder: Scale }

const methodHint: Record<AllocationMethod, string> = {
  percentage: 'Persen dari pemasukan periode. Total semua aturan persentase maksimal 100%.',
  fixed: 'Nominal tetap tiap periode, didanai sesuai prioritas.',
  remainder: 'Mendapat bagian dari sisa dana setelah aturan lain, sesuai bobot.',
}

export function AddRuleSheet({ householdId, categories, defaultFrom, action }: {
  householdId: string
  categories: { id: string; name: string; kind: string; icon: string; color: CategoryColor }[]
  defaultFrom: string
  action: Action
}) {
  const [open, setOpen] = useState(false)
  const [method, setMethod] = useState<AllocationMethod>('percentage')
  const [state, formAction] = useActionState(action, initialState)
  useEffect(() => { if (state.ok) setOpen(false) }, [state])
  const e = state.errors ?? {}
  return (
    <Sheet open={open} onOpenChange={setOpen} title="Aturan alokasi" description="Saat pemasukan dicatat, alokasi dibagi otomatis ke pos-pos ini. Alokasi bersifat virtual: uang tidak berpindah rekening."
      trigger={<Button size="sm" variant="secondary"><Plus aria-hidden size={18} /> Aturan</Button>}>
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="householdId" value={householdId} />
        <Field label="Kategori induk" htmlFor="rule-cat" error={e.categoryId}>
          <Dropdown id="rule-cat" name="categoryId" label="Kategori induk" placeholder="Pilih kategori" searchPlaceholder="Cari kategori" invalid={!!e.categoryId}
            options={categories.map((c) => ({ value: c.id, label: c.name, icon: iconEl(CATEGORY_ICONS[c.icon], colorClass[c.color].text), meta: c.kind === 'savings' ? 'Tabungan' : undefined }))} />
        </Field>
        <Field label="Metode" htmlFor="rule-method" hint={methodHint[method]}>
          <Dropdown id="rule-method" name="method" label="Metode alokasi" value={method} onValueChange={(v) => setMethod(v as AllocationMethod)}
            options={(Object.keys(allocationMethodLabel) as AllocationMethod[]).map((v) => ({ value: v, label: allocationMethodLabel[v], icon: iconEl(methodIcon[v]) }))} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={method === 'percentage' ? 'Persen (%)' : method === 'fixed' ? 'Nominal (Rp)' : 'Bobot'} htmlFor="rule-value" error={e.value}>
            <Input leadingIcon={methodIcon[method]} id="rule-value" name="value" inputMode="decimal" required={method !== 'remainder'} placeholder={method === 'remainder' ? '1' : method === 'percentage' ? '30' : '1.500.000'} />
          </Field>
          <Field label="Prioritas" htmlFor="rule-prio" hint="Kecil = didanai lebih dulu." error={e.priority}>
            <Input leadingIcon={Hash} id="rule-prio" name="priority" type="number" min={1} max={999} defaultValue={100} />
          </Field>
        </div>
        <Field label="Berlaku mulai" htmlFor="rule-from" error={e.effectiveFrom}>
          <Input leadingIcon={CalendarDays} id="rule-from" name="effectiveFrom" type="date" required defaultValue={defaultFrom} />
        </Field>
        <FormStatus state={state.ok ? initialState : state} />
        <SubmitButton block>Simpan aturan</SubmitButton>
      </form>
    </Sheet>
  )
}

function EndRuleButton({ householdId, ruleId, today, action }: { householdId: string; ruleId: string; today: string; action: Action }) {
  const [state, formAction] = useActionState(action, initialState)
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="householdId" value={householdId} />
      <input type="hidden" name="ruleId" value={ruleId} />
      <input type="hidden" name="endDate" value={today} />
      {state.message && !state.ok && <span className="text-caption text-danger">{state.message}</span>}
      <SubmitButton variant="ghost" size="sm" pendingText="…">Hentikan</SubmitButton>
    </form>
  )
}

export function AllocationRuleTable({ householdId, rules, today, endAction }: { householdId: string; rules: RuleView[]; today: string; endAction: Action }) {
  if (!rules.length) return <p className="px-4 py-6 text-center text-body-sm text-ink-muted">Belum ada aturan alokasi.</p>
  return (
    <ul className="divide-y divide-line">
      {rules.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-body-strong">{r.categoryName}</p>
            <p className="text-body-sm text-ink-muted">
              {allocationMethodLabel[r.method]} · prioritas {r.priority}
              {r.effectiveTo ? ` · berakhir ${r.effectiveTo}` : ''}
            </p>
          </div>
          <Badge tone="primary" className="tabular">
            {r.method === 'percentage' ? `${Number(r.value)}%` : r.method === 'fixed' ? formatRupiah(r.value) : `bobot ${Number(r.value ?? 1)}`}
          </Badge>
          {!r.effectiveTo && <EndRuleButton householdId={householdId} ruleId={r.id} today={today} action={endAction} />}
        </li>
      ))}
    </ul>
  )
}

export function PeriodActions({ householdId, periodId, closed, allocateAction, closeAction }: {
  householdId: string
  periodId: string
  closed: boolean
  allocateAction: Action
  closeAction: Action
}) {
  const [state, formAction] = useActionState(allocateAction, initialState)
  const [closeState, closeFormAction] = useActionState(closeAction, initialState)
  const [open, setOpen] = useState(false)
  useEffect(() => { if (closeState.ok) setOpen(false) }, [closeState])
  if (closed) return <Badge>Periode ditutup</Badge>
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
      <form action={formAction} className="contents">
        <input type="hidden" name="householdId" value={householdId} />
        <input type="hidden" name="periodId" value={periodId} />
        <Button type="submit" name="mode" value="recalculate" size="sm">Hitung alokasi</Button>
        <Button type="submit" name="mode" value="incremental" size="sm" variant="secondary" title="Hanya membagi pemasukan yang belum dialokasikan">Alokasikan pemasukan baru</Button>
      </form>
        <Sheet open={open} onOpenChange={setOpen} title="Tutup periode"
          description="Setelah ditutup, transaksi bertanggal di periode ini tidak bisa ditambah, diubah, atau dibatalkan. Koreksi dicatat sebagai penyesuaian di periode berjalan."
          trigger={<Button size="sm" variant="ghost">Tutup periode</Button>}>
          <form action={closeFormAction} className="space-y-4">
            <input type="hidden" name="householdId" value={householdId} />
            <input type="hidden" name="periodId" value={periodId} />
            <Field label='Ketik "TUTUP" untuk mengonfirmasi' htmlFor="confirm-close" error={closeState.errors?.confirm}>
              <Input id="confirm-close" name="confirm" autoComplete="off" required />
            </Field>
            <FormStatus state={closeState.ok ? initialState : closeState} />
            <SubmitButton variant="danger" block>Tutup periode</SubmitButton>
          </form>
        </Sheet>
      </div>
      <FormStatus state={state} />
    </div>
  )
}
