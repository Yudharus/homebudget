import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

type Tone = 'info' | 'success' | 'warning' | 'danger'
const styles: Record<Tone, string> = {
  info: 'bg-info-subtle text-info',
  success: 'bg-primary-subtle text-primary-ink',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
}
const icons = { info: Info, success: CheckCircle2, warning: AlertTriangle, danger: XCircle }

export function Alert({ tone = 'info', title, children, className }: { tone?: Tone; title?: string; children?: React.ReactNode; className?: string }) {
  const Icon = icons[tone]
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('flex animate-pop-in gap-3 rounded-md px-4 py-3', styles[tone], className)}>
      <Icon aria-hidden size={20} strokeWidth={1.75} className="mt-px shrink-0" />
      <div className="space-y-0.5">
        {title && <p className="text-body-strong">{title}</p>}
        {children && <div className="text-body-sm text-ink">{children}</div>}
      </div>
    </div>
  )
}
