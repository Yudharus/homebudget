'use client'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Drawer } from 'vaul'
import { Check, ChevronDown, Plus, Search } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useInSheet } from '@/lib/sheet-context'
import { useMediaQuery } from '@/lib/use-media-query'

export type DropdownOption = {
  value: string
  label: string
  /** Elemen ikon, mis. <Wallet />. Berupa elemen (bukan komponen) agar bisa dikirim dari Server Component. */
  icon?: React.ReactNode
  /** Info di kanan item, mis. saldo rekening. */
  meta?: string
  /** Judul kelompok, mis. nama kategori induk. */
  group?: string
  /** Menjorok (subkategori). */
  indent?: boolean
  /** Teks tambahan untuk pencarian (tidak ditampilkan). */
  keywords?: string
  disabled?: boolean
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/**
 * Pemilih satu nilai. Bentuk pemicu sama dengan Input + chevron.
 * Desktop: menu melayang (shadow-2). Mobile: bottom sheet. Lebih dari 8 item: ada kolom pencarian.
 * Nilai dikirim lewat <input type="hidden" name>, jadi bisa dipakai di form Server Action maupun GET.
 */
export function Dropdown({
  id,
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Pilih',
  label,
  searchPlaceholder = 'Cari',
  invalid,
  disabled,
  submitOnChange,
  className,
  onCreate,
  createLabel = 'Tambah baru',
}: {
  id?: string
  name?: string
  options: DropdownOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (v: string) => void
  placeholder?: string
  /** Judul sheet di mobile & label aksesibel daftar. */
  label: string
  searchPlaceholder?: string
  invalid?: boolean
  disabled?: boolean
  submitOnChange?: boolean
  className?: string
  /** Tampilkan tombol tambah di bawah daftar. Menerima teks pencarian saat ini (bisa kosong). */
  onCreate?: (query: string) => void
  createLabel?: string
}) {
  const autoId = useId()
  const baseId = id ?? autoId
  const listId = `${baseId}-list`
  const [inner, setInner] = useState(defaultValue ?? '')
  const selected = value !== undefined ? value : inner
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const isMobile = useMediaQuery('(max-width: 767px)')
  const inSheet = useInSheet()
  const searchable = options.length > 8
  const current = options.find((o) => o.value === selected)

  const filtered = useMemo(() => {
    const q = norm(query.trim())
    if (!q) return options
    return options.filter((o) => norm(`${o.label} ${o.group ?? ''} ${o.keywords ?? ''} ${o.meta ?? ''}`).includes(q))
  }, [options, query])
  const enabled = filtered.filter((o) => !o.disabled)

  useEffect(() => {
    if (!open) return
    setQuery('')
    const idx = Math.max(0, options.filter((o) => !o.disabled).findIndex((o) => o.value === selected))
    setActive(idx)
    const t = setTimeout(() => (searchable && !isMobile ? searchRef.current : listRef.current)?.focus(), 30)
    return () => clearTimeout(t)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  function choose(o: DropdownOption) {
    if (o.disabled) return
    if (value === undefined) setInner(o.value)
    onValueChange?.(o.value)
    setOpen(false)
    triggerRef.current?.focus()
    if (submitOnChange) setTimeout(() => triggerRef.current?.closest('form')?.requestSubmit(), 0)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(enabled.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(enabled.length - 1) }
    else if (e.key === 'Enter') { e.preventDefault(); const o = enabled[active]; if (o) choose(o) }
  }

  const activeValue = enabled[active]?.value
  let lastGroup: string | undefined
  const list = (
    <div className="flex min-h-0 flex-col">
      {searchable && (
        <div className="relative m-1 mb-2 shrink-0">
          <Search aria-hidden size={16} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0) }}
            onKeyDown={onKeyDown}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            aria-controls={listId}
            aria-activedescendant={activeValue ? `${baseId}-opt-${activeValue}` : undefined}
            className="h-9 w-full rounded-sm border border-line-strong bg-bg-100 pr-3 pl-9 text-body-sm text-ink placeholder:text-ink-subtle"
          />
        </div>
      )}
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        aria-activedescendant={activeValue ? `${baseId}-opt-${activeValue}` : undefined}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none focus-visible:shadow-none"
      >
        {filtered.map((o) => {
          const header = o.group && o.group !== lastGroup ? o.group : null
          lastGroup = o.group
          const idx = enabled.indexOf(o)
          const isSel = o.value === selected
          return (
            <li key={o.value} role="presentation">
              {header && <div role="presentation" className="overline-label px-3 pt-3 pb-1">{header}</div>}
              <div
                id={`${baseId}-opt-${o.value}`}
                role="option"
                aria-selected={isSel}
                aria-disabled={o.disabled || undefined}
                data-index={idx}
                onMouseMove={() => idx >= 0 && setActive(idx)}
                onClick={() => choose(o)}
                className={cn(
                  'flex h-11 cursor-pointer items-center gap-3 rounded-sm px-3 text-body text-ink md:h-10',
                  o.indent && 'pl-8',
                  idx === active && 'bg-bg-300',
                  isSel && 'text-primary-ink',
                  o.disabled && 'cursor-not-allowed opacity-50',
                )}
              >
                <Check aria-hidden size={16} strokeWidth={2} className={cn('shrink-0', isSel ? 'text-primary-ink' : 'invisible')} />
                {o.icon && <span aria-hidden className={cn('flex shrink-0 [&_svg]:size-[18px]', isSel ? 'text-primary-ink' : 'text-ink-muted')}>{o.icon}</span>}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.meta && <span className="shrink-0 tabular text-caption text-ink-subtle">{o.meta}</span>}
              </div>
            </li>
          )
        })}
        {!filtered.length && <li role="presentation" className="px-3 py-6 text-center text-body-sm text-ink-muted">Tidak ada yang cocok.</li>}
      </ul>
      {onCreate && (
        <button type="button"
          onClick={() => { const q = query.trim(); setOpen(false); onCreate(q) }}
          className="mt-1 flex h-11 shrink-0 items-center gap-2 rounded-sm border-t border-line px-3 text-left text-label text-primary-ink hover:bg-bg-300 md:h-10">
          <Plus aria-hidden size={16} strokeWidth={2} />
          <span className="truncate">{query.trim() ? `${createLabel}: “${query.trim()}”` : createLabel}</span>
        </button>
      )}
    </div>
  )

  const trigger = (
    <button
      ref={triggerRef}
      id={baseId}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={listId}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      onClick={isMobile ? () => setOpen(true) : undefined}
      onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true) } }}
      className={cn(
        'flex h-control-md w-full items-center gap-2 rounded-md border border-line-strong bg-bg-200 px-3 text-left text-body transition-colors',
        'hover:border-ink-subtle aria-[invalid=true]:border-danger disabled:opacity-50',
        open && 'border-primary',
        className,
      )}
    >
      {current?.icon && <span aria-hidden className="flex shrink-0 text-ink-muted [&_svg]:size-[18px]">{current.icon}</span>}
      <span className={cn('min-w-0 flex-1 truncate', current ? 'text-ink' : 'text-ink-subtle')}>{current?.label ?? placeholder}</span>
      <ChevronDown aria-hidden size={18} strokeWidth={1.75} className={cn('shrink-0 text-ink-muted transition-transform', open && 'rotate-180')} />
    </button>
  )

  const hidden = name ? <input type="hidden" name={name} value={selected ?? ''} /> : null

  if (isMobile) {
    const Root = inSheet ? Drawer.NestedRoot : Drawer.Root
    return (
      <>
        {trigger}
        {hidden}
        <Root open={open} onOpenChange={setOpen}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-[60] bg-scrim" />
            <Drawer.Content className="fixed inset-x-0 bottom-0 z-[70] flex max-h-[80dvh] flex-col rounded-t-xl surface-sheet shadow-sheet outline-none">
              <div aria-hidden className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-line-strong" />
              <Drawer.Title className="px-5 pt-3 pb-2 text-h3">{label}</Drawer.Title>
              <Drawer.Description className="sr-only">Pilih salah satu</Drawer.Description>
              <div className="flex min-h-0 flex-col px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{list}</div>
            </Drawer.Content>
          </Drawer.Portal>
        </Root>
      </>
    )
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      {hidden}
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className="z-[70] flex animate-pop-in origin-(--radix-popover-content-transform-origin) max-h-[min(360px,var(--radix-popover-content-available-height))] w-[max(var(--radix-popover-trigger-width),240px)] flex-col rounded-md surface-sheet p-1 shadow-2 outline-none"
        >
          {list}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
