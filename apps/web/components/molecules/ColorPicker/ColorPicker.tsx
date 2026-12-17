'use client'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Pilihan warna berupa swatch radio. `swatchClass` berisi kelas latar warna penuh. */
export function ColorPicker({ name, label, options, defaultValue, onChange }: {
  name: string
  label: string
  options: { key: string; label: string; swatchClass: string }[]
  defaultValue?: string
  onChange?: (key: string) => void
}) {
  const [value, setValue] = useState(defaultValue ?? '')
  return (
    <fieldset>
      <legend className="mb-1.5 text-label text-ink-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.key} title={o.label}
            className={cn(
              'relative flex size-9 cursor-pointer items-center justify-center rounded-full ring-offset-2 ring-offset-bg-200 transition-transform hover:scale-105',
              'has-[:focus-visible]:shadow-[var(--focus-ring)]',
              o.swatchClass,
              value === o.key && 'ring-2 ring-ink',
            )}>
            <input type="radio" name={name} value={o.key} checked={value === o.key} className="sr-only" aria-label={o.label}
              onChange={() => { setValue(o.key); onChange?.(o.key) }} />
            {value === o.key && <Check aria-hidden size={16} strokeWidth={2.5} className="text-bg-000" />}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
