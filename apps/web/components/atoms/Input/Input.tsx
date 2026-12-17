import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { controlClass } from '@/lib/styles'

export { controlClass }

/** Input teks. `leadingIcon` opsional (dekoratif, 18px) di sisi kiri. */
export function Input({ className, leadingIcon: Icon, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { leadingIcon?: LucideIcon }) {
  if (!Icon) return <input className={cn(controlClass, className)} {...rest} />
  return (
    <div className="relative">
      <Icon aria-hidden size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
      <input className={cn(controlClass, 'pl-10', className)} {...rest} />
    </div>
  )
}
