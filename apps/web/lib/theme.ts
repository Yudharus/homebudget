export type Theme = 'dark' | 'light'
export const THEME_COOKIE = 'hb-theme'
export const THEME_COLOR: Record<Theme, string> = { dark: '#070908', light: '#F4F7F3' }
export const parseTheme = (v: string | undefined | null): Theme => (v === 'light' ? 'light' : 'dark')
