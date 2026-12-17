import { cn } from '@/lib/cn'

import { controlClass } from '@/lib/styles'
export { controlClass }
export function Input({ className, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, className)} {...rest} />
}
