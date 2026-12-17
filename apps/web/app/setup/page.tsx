import { redirect } from 'next/navigation'
import { AuthLayout } from '@/components/templates/AuthLayout'
import { isSupabaseConfigured } from '@/lib/env'

export const metadata = { title: 'Setup' }

/** Ditampilkan bila variabel lingkungan Supabase belum diisi. */
export default function SetupPage() {
  if (isSupabaseConfigured) redirect('/')
  const code = 'rounded-sm bg-bg-300 px-1.5 py-0.5 font-mono text-code text-ink'
  return (
    <AuthLayout title="Sambungkan Supabase" subtitle="Kas Serumah butuh project Supabase sebagai database dan auth.">
      <ol className="list-decimal space-y-3 pl-5 text-body-sm text-ink-muted">
        <li>Buat project di supabase.com (region Singapore).</li>
        <li>Jalankan migrasi di <span className={code}>supabase/migrations</span> lewat SQL Editor atau <span className={code}>supabase db push</span>.</li>
        <li>Salin <span className={code}>apps/web/.env.example</span> menjadi <span className={code}>apps/web/.env.local</span>, lalu isi URL dan publishable key dari Project Settings → API.</li>
        <li>Jalankan ulang <span className={code}>pnpm dev</span>.</li>
      </ol>
      <p className="mt-4 text-caption text-ink-subtle">Panduan lengkap ada di README.md di root proyek.</p>
    </AuthLayout>
  )
}
