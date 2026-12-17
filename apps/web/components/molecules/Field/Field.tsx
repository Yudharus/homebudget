import { Label } from '@/components/atoms/Label'
import { cn } from '@/lib/cn'

/** Label + kontrol + hint/error. Kontrol diberi id `htmlFor` oleh pemanggil. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  className,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-caption text-danger">{error}</p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-caption text-ink-subtle">{hint}</p>
      ) : null}
    </div>
  )
}
