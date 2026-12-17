'use client'
import { useActionState } from 'react'
import { Input } from '@/components/atoms/Input'
import { Dropdown } from '@/components/molecules/Dropdown'
import { CalendarDays, Clock, Home, UserRound } from 'lucide-react'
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
        <Input leadingIcon={Home} id="hh-name" name="name" defaultValue={household.name} required maxLength={80} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal mulai periode" htmlFor="hh-day" hint="Mis. 25 jika periode mengikuti tanggal gajian." error={e.periodStartDay}>
          <Input leadingIcon={CalendarDays} id="hh-day" name="periodStartDay" type="number" min={1} max={28} defaultValue={household.period_start_day} required />
        </Field>
        <Field label="Zona waktu" htmlFor="hh-tz" error={e.timezone}>
          <Dropdown id="hh-tz" name="timezone" label="Zona waktu" defaultValue={household.timezone}
            options={[
              { value: 'Asia/Jakarta', label: 'WIB', meta: 'Asia/Jakarta', icon: <Clock strokeWidth={1.75} /> },
              { value: 'Asia/Makassar', label: 'WITA', meta: 'Asia/Makassar', icon: <Clock strokeWidth={1.75} /> },
              { value: 'Asia/Jayapura', label: 'WIT', meta: 'Asia/Jayapura', icon: <Clock strokeWidth={1.75} /> },
            ]} />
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
        <Input leadingIcon={UserRound} id="pf-name" name="displayName" defaultValue={displayName} maxLength={60} />
      </Field>
      <FormStatus state={state} />
      <SubmitButton variant="secondary">Simpan</SubmitButton>
    </form>
  )
}
