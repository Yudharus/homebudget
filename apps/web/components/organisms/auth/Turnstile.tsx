'use client'
import Script from 'next/script'

/** Cloudflare Turnstile (opsional). Token terkirim sebagai field `cf-turnstile-response` dan diverifikasi Supabase Auth. */
export function Turnstile({ siteKey, nonce }: { siteKey: string; nonce?: string }) {
  if (!siteKey) return null
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" nonce={nonce} async defer />
      <div className="cf-turnstile" data-sitekey={siteKey} data-theme="dark" data-language="id" />
    </>
  )
}
