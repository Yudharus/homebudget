'use client'
import { useRouter } from 'next/navigation'
import { Sheet } from '@/components/molecules/Sheet'

/** Sheet "Tambah transaksi" di atas halaman yang sedang dibuka. Menutup sheet = kembali. */
export function AddSheet({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  return (
    <Sheet open onOpenChange={(o) => { if (!o) router.back() }} title="Tambah transaksi">
      {children}
    </Sheet>
  )
}
