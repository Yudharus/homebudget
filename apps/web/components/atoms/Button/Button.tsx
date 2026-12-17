import Link from 'next/link'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed',
  secondary: 'bg-bg-200 text-ink border border-line-strong hover:bg-bg-300',
  ghost: 'text-ink-muted hover:bg-bg-300 hover:text-ink',
  danger: 'bg-danger-subtle text-danger border border-danger/40 hover:bg-bg-300',
}
const sizes: Record<ButtonSize, string> = {
  sm: 'h-control-sm px-3 text-label rounded-sm',
  md: 'h-control-md px-4 text-button rounded-md',
  lg: 'h-control-lg px-5 text-button rounded-md',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', block = false, extra?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap select-none',
    'transition-[background-color,color,border-color,transform] duration-(--duration-fast) ease-(--ease-standard) active:scale-[0.98]',
    'disabled:opacity-50 disabled:pointer-events-none',
    variants[variant],
    sizes[size],
    block && 'w-full',
    extra,
  )
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; block?: boolean }

export function Button({ variant, size, block, className, type = 'button', ...rest }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={buttonClass(variant, size, block, className)} {...rest} />
}

export function ButtonLink({ variant, size, block, className, ...rest }: Common & React.ComponentProps<typeof Link>) {
  return <Link className={buttonClass(variant, size, block, className)} {...rest} />
}
