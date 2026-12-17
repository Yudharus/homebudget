import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from '@/lib/env'

const PUBLIC_PREFIXES = ['/login', '/register', '/reset', '/auth', '/setup', '/manifest.webmanifest', '/icon']

/** Refresh sesi di setiap request dan alihkan pengguna yang belum login ke /login. */
export async function updateSession(request: NextRequest, requestHeaders: Headers) {
  let response = NextResponse.next({ request: { headers: requestHeaders } })
  const path = request.nextUrl.pathname

  if (!isSupabaseConfigured) {
    if (path.startsWith('/setup')) return response
    return NextResponse.redirect(new URL('/setup', request.url))
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request: { headers: requestHeaders } })
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // Jangan menaruh kode di antara createServerClient dan getClaims (lihat dokumentasi @supabase/ssr).
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims)
  const isPublic = PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = path === '/' ? '' : `?next=${encodeURIComponent(path)}`
    const redirect = NextResponse.redirect(url)
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }
  if (signedIn && (path === '/login' || path === '/register')) {
    const redirect = NextResponse.redirect(new URL('/', request.url))
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }
  return response
}
