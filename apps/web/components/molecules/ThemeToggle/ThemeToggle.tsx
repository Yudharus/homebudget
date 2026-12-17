'use client'
import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/cn'
import { THEME_COLOR, THEME_COOKIE, parseTheme, type Theme } from '@/lib/theme'

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>('dark')
  useEffect(() => { setTheme(parseTheme(document.documentElement.dataset.theme)) }, [])
  const change = (t: Theme) => { applyTheme(t); setTheme(t) }
  return [theme, change] as const
}

/** Tombol ikon: ganti mode gelap ⇄ terang. */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, change] = useTheme()
  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'light' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'
  return (
    <button type="button" onClick={() => change(next)} aria-label={label} title={label}
      className={cn('inline-flex size-control-md items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-bg-300 hover:text-ink', className)}>
      {theme === 'dark'
        ? <Sun key="sun" aria-hidden size={20} strokeWidth={1.75} className="animate-icon-in text-cat-amber" />
        : <Moon key="moon" aria-hidden size={20} strokeWidth={1.75} className="animate-icon-in text-cat-lavender" />}
    </button>
  )
}

/** Pilihan tema berlabel (halaman Settings). */
export function ThemeSwitch() {
  const [theme, change] = useTheme()
  const opts: { value: Theme; label: string; icon: typeof Sun; active: string }[] = [
    { value: 'dark', label: 'Gelap', icon: Moon, active: 'bg-cat-lavender-subtle text-cat-lavender' },
    { value: 'light', label: 'Terang', icon: Sun, active: 'bg-cat-amber-subtle text-cat-amber' },
  ]
  return (
    <div role="radiogroup" aria-label="Tema tampilan" className="grid grid-cols-2 gap-1 rounded-md bg-bg-200 p-1 sm:max-w-xs">
      {opts.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={theme === o.value} onClick={() => change(o.value)}
          className={cn('inline-flex h-10 items-center justify-center gap-2 rounded-sm text-label transition-colors',
            theme === o.value ? o.active : 'text-ink-muted hover:text-ink')}>
          <o.icon aria-hidden size={18} strokeWidth={1.75} /> {o.label}
        </button>
      ))}
    </div>
  )
}
