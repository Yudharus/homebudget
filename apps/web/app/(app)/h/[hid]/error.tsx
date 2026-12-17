'use client'
import { Alert } from '@/components/molecules/Alert'
import { Button } from '@/components/atoms/Button'

export default function HouseholdError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg space-y-4 py-10">
      <Alert tone="danger" title="Terjadi kesalahan">
        {error.message || 'Gagal memuat data. Periksa koneksi lalu coba lagi.'}
      </Alert>
      <Button variant="secondary" onClick={reset}>Coba lagi</Button>
    </div>
  )
}
