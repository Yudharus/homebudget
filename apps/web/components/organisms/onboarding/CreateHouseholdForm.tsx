'use client'
import { useActionState } from 'react'
import { Home, UserRound } from 'lucide-react'
import { Input } from '@/components/atoms/Input'
import { Field } from '@/components/molecules/Field'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'
import { FormStatus } from '@/components/molecules/FormStatus'

export function CreateHouseholdForm({ action, defaultDisplayName }: { action: (s: ActionState, fd: FormData) => Promise<ActionState>; defaultDisplayName?: string }) {
  const [state, formAction] = useActionState(action, initialState)
  return (
    <form action={formAction} className="space-y-4">
      <Field label="Nama household" htmlFor="name" hint="Contoh: Keluarga Budi & Sari" error={state.errors?.name}>
        <Input leadingIcon={Home} id="name" name="name" required maxLength={80} autoFocus />
      </Field>
      <Field label="Nama tampilan Anda" htmlFor="displayName" hint="Opsional." error={state.errors?.displayName}>
        <Input leadingIcon={UserRound} id="displayName" name="displayName" defaultValue={defaultDisplayName} maxLength={60} />
      </Field>
      <FormStatus state={state} />
      <SubmitButton block size="lg" pendingText="Menyiapkan…">Buat household</SubmitButton>
    </form>
  )
}
