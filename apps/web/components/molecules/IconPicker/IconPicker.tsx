'use client'
import { useState } from 'react'
import { cn } from '@/lib/cn'

/** Pilihan ikon berupa grid radio. Nilai terkirim lewat input radio `name`. */
export function IconPicker({ name, options, defaultValue, label }: {
  name: string
  options: { key: string; icon: React.ReactNode }[]
  defaultValue?: string
  label: string
}) {
  const [value, setValue] = useState(defaultValue ?? '')
  return (
    <fieldset>
      <legend className="mb-1.5 text-label text-ink-muted">{label}</legend>
      <div className="grid max-h-44 grid-cols-8 gap-1.5 overflow-y-auto rounded-md border border-line bg-bg-100 p-2 sm:grid-cols-10">
        {options.map((o) => (
          <label key={o.key} title={o.key}
            className={cn(
              'flex aspect-square cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-bg-300 hover:text-ink [&_svg]:size-5',
              'has-[:focus-visible]:shadow-[var(--focus-ring)]',
              value === o.key && 'bg-primary-subtle text-primary-ink hover:bg-primary-subtle hover:text-primary-ink',
            )}>
            <input type="radio" name={name} value={o.key} checked={value === o.key} onChange={() => setValue(o.key)} className="sr-only" aria-label={o.key} />
            {o.icon}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
