import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { getTheme } from '@/lib/theme-server'
import { THEME_COLOR } from '@/lib/theme'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-jakarta' })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], weight: ['500'], variable: '--font-jetbrains' })

export const metadata: Metadata = {
  title: { default: 'Kas Serumah', template: '%s · Kas Serumah' },
  description: 'Manage your money, secure your future, and organize your household.',
  applicationName: 'Kas Serumah',
}

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme()
  return { themeColor: THEME_COLOR[theme], colorScheme: theme, width: 'device-width', initialScale: 1 }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await getTheme()
  return (
    <html lang="id" data-theme={theme} className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body>{children}</body>
    </html>
  )
}
