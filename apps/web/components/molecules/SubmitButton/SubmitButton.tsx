'use client'
import { useFormStatus } from 'react-dom'
import { Button, type ButtonSize, type ButtonVariant } from '@/components/atoms/Button'
import { Spinner } from '@/components/atoms/Spinner'

export function SubmitButton({ children, variant = 'primary', size = 'md', block, pendingText }: {
  children: React.ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  pendingText?: string
}) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" variant={variant} size={size} block={block} disabled={pending} aria-busy={pending}>
      {pending ? (<><Spinner /> {pendingText ?? 'Menyimpan…'}</>) : children}
    </Button>
  )
}
