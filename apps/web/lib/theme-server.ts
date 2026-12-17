import 'server-only'
import { cookies } from 'next/headers'
import { THEME_COOKIE, parseTheme } from './theme'

/** Tema dari cookie, dibaca di server agar halaman langsung tampil dengan tema yang benar (tanpa kedip). */
export async function getTheme() {
  return parseTheme((await cookies()).get(THEME_COOKIE)?.value)
}
