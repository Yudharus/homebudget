'use client'
import { useActionState, useEffect, useState } from 'react'
import { MoreVertical } from 'lucide-react'
import { IconButton } from '@/components/atoms/IconButton'
import { Input } from '@/components/atoms/Input'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { Sheet } from '@/components/molecules/Sheet'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'

/** Batalkan transaksi (void) dengan alasan wajib. "Edit" = void lalu catat transaksi baru. */
export function VoidTransactionButton({ householdId, transactionId, title, detail, action }: {
  householdId: string
  transactionId: string
  title: string
  detail: string
  action: (s: ActionState, fd: FormData) => Promise<ActionState>
}) {
  const [open, setOpen] = useState(false)
  const [state, formAction] = useActionState(action, initialState)
  useEffect(() => { if (state.ok) setOpen(false) }, [state])
  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Batalkan transaksi"
      description="Transaksi tidak dihapus, tetapi ditandai batal dan saldo dikembalikan. Untuk mengoreksi, batalkan lalu catat ulang."
      trigger={<IconButton label={`Opsi untuk ${title}`} className="size-8"><MoreVertical size={18} strokeWidth={1.75} /></IconButton>}
    >
      <form action={formAction} className="space-y-4">
        <div className="rounded-md bg-bg-100 px-4 py-3">
          <p className="text-body-strong">{title}</p>
          <p className="text-body-sm text-ink-muted">{detail}</p>
        </div>
        <input type="hidden" name="householdId" value={householdId} />
        <input type="hidden" name="transactionId" value={transactionId} />
        <Field label="Alasan pembatalan" htmlFor={`reason-${transactionId}`} error={state.errors?.reason}>
          <Input id={`reason-${transactionId}`} name="reason" required minLength={3} maxLength={200} placeholder="Salah input nominal" />
        </Field>
        <FormStatus state={state.ok ? initialState : state} />
        <SubmitButton variant="danger" block pendingText="Membatalkan…">Batalkan transaksi</SubmitButton>
      </form>
    </Sheet>
  )
}
