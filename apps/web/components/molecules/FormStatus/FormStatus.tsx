import { Alert } from '@/components/molecules/Alert'
import type { ActionState } from '@/lib/actions/result'

/** Pesan hasil Server Action di atas/bawah form. */
export function FormStatus({ state }: { state: ActionState }) {
  if (!state.message) return null
  return <Alert tone={state.ok ? 'success' : 'danger'}>{state.message}</Alert>
}
