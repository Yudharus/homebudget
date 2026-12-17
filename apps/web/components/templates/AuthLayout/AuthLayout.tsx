import { Logo } from '@/components/atoms/Logo'

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <Logo />
        <div className="rounded-xl border border-line bg-bg-100 p-6 md:p-8">
          <h1 className="text-h1">{title}</h1>
          {subtitle && <p className="mt-1 text-body-sm text-ink-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="text-center text-body-sm text-ink-muted">{footer}</div>}
        <p className="text-center text-caption text-ink-subtle">Manage your money, secure your future, and organize your household.</p>
      </div>
    </div>
  )
}
