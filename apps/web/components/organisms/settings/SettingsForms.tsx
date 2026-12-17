'use client'
import { useActionState } from 'react'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>

export function HouseholdSettingsForm({ household, action }: {
  household: { id: string; name: string; period_start_day: number; timezone: string }
  action: Action
}) {
  const [state, formAction] = useActionState(action, initialState)
  const e = state.errors ?? {}
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="householdId" value={household.id} />
      <Field label="Nama household" htmlFor="hh-name" error={e.name}>
        <Input id="hh-name" name="name" defaultValue={household.name} required maxLength={80} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal mulai periode" htmlFor="hh-day" hint="Mis. 25 jika periode mengikuti tanggal gajian." error={e.periodStartDay}>
          <Input id="hh-day" name="periodStartDay" type="number" min={1} max={28} defaultValue={household.period_start_day} required />
        </Field>
        <Field label="Zona waktu" htmlFor="hh-tz" error={e.timezone}>
          <Select id="hh-tz" name="timezone" defaultValue={household.timezone}>
            <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
            <option value="Asia/Makassar">WITA (Asia/Makassar)</option>
            <option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
          </Select>
        </Field>
      </div>
      <FormStatus state={state} />
      <SubmitButton variant="secondary">Simpan</SubmitButton>
    </form>
  )
}

export function ProfileForm({ householdId, displayName, action }: { householdId: string; displayName: string; action: Action }) {
  const [state, formAction] = useActionState(action, initialState)
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="householdId" value={householdId} />
      <Field label="Nama tampilan" htmlFor="pf-name">
        <Input id="pf-name" name="displayName" defaultValue={displayName} maxLength={60} />
      </Field>
      <FormStatus state={state} />
      <SubmitButton variant="secondary">Simpan</SubmitButton>
    </form>
  )
}
