import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'
import { controlClass } from '@/lib/styles'

/** Select native bergaya HomeBudget: tetap ramah sentuh dan pembaca layar di HP. */
export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cn(controlClass, 'appearance-none pr-10', className)} {...rest}>
        {children}
      </select>
      <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted" />
    </div>
  )
}
