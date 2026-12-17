import { cn } from '@/lib/cn'

/** Tombol ikon. `label` wajib (aria-label) karena tidak ada teks yang terlihat. */
export function IconButton({ label, className, type = 'button', ...rest }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn('inline-flex size-control-md items-center justify-center rounded-md text-ink-muted hover:bg-bg-300 hover:text-ink transition-[background-color,color,transform] duration-(--duration-fast) active:scale-95', className)}
      {...rest}
    />
  )
}
