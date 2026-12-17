import { cn } from '@/lib/cn'

export function Keyline({ className }: { className?: string }) {
  return <hr className={cn('border-0 border-t border-line', className)} />
}
