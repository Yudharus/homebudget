'use client'
import { useState } from 'react'
import { groupDigits } from '@homebudget/shared/rupiah'
import { cn } from '@/lib/cn'

/** Input nominal Rupiah dengan pemisah ribuan otomatis. Nilai terkirim berupa teks "1.250.000". */
export function AmountField({
  id,
  name,
  defaultValue,
  large = false,
  allowNegative = false,
  invalid,
  required,
  autoFocus,
}: {
  id: string
  name: string
  defaultValue?: number | string
  large?: boolean
  allowNegative?: boolean
  invalid?: boolean
  required?: boolean
  autoFocus?: boolean
}) {
  const init = defaultValue === undefined || defaultValue === '' ? '' : String(Math.round(Number(defaultValue)))
  const [neg, setNeg] = useState(init.startsWith('-'))
  const [value, setValue] = useState(groupDigits(init))
  return (
    <div className={cn('flex items-center gap-2 rounded-md border border-line-strong bg-bg-200 px-3 focus-within:shadow-[var(--focus-ring)]', large ? 'h-16' : 'h-control-md', invalid && 'border-danger')}>
      {allowNegative && (
        <button type="button" onClick={() => setNeg((v) => !v)} className="rounded-sm px-1 text-ink-muted hover:text-ink" aria-label={neg ? 'Ubah ke positif' : 'Ubah ke negatif'}>
          {neg ? '−' : '+'}
        </button>
      )}
      <span className={cn('text-ink-muted', large ? 'text-h2' : 'text-body')}>Rp</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        required={required}
        autoFocus={autoFocus}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        value={value}
        onChange={(e) => setValue(groupDigits(e.target.value))}
        className={cn('w-full min-w-0 bg-transparent tabular text-ink placeholder:text-ink-subtle focus:shadow-none', large ? 'text-display' : 'text-body')}
        style={{ outline: 'none' }}
      />
      <input type="hidden" name={name} value={value ? `${neg ? '-' : ''}${value}` : ''} />
    </div>
  )
}
