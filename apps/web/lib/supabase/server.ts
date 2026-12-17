import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/env'

/** Klien Supabase untuk Server Components & Server Actions: memakai JWT pengguna dari cookie, sehingga RLS berlaku. */
export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Dipanggil dari Server Component: sesi di-refresh oleh proxy.ts.
        }
      },
    },
  })
}

/** Klaim JWT terverifikasi (JWKS). null jika belum login. */
export async function getUserClaims() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return data?.claims ?? null
}
