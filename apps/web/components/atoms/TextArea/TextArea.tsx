import { cn } from '@/lib/cn'

export function TextArea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn('min-h-24 w-full rounded-md border border-line-strong bg-bg-200 px-3 py-2 text-body text-ink placeholder:text-ink-subtle', className)}
      {...rest}
    />
  )
}
