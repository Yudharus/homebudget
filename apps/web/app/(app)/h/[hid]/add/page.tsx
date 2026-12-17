import { SectionHeader } from '@/components/molecules/SectionHeader'
import { AddTransaction } from './AddTransaction'

export const metadata = { title: 'Tambah transaksi' }

export default async function AddPage({ params }: { params: Promise<{ hid: string }> }) {
  const { hid } = await params
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <SectionHeader as="h1" title="Tambah transaksi" />
      <div className="rounded-xl border border-line bg-bg-100 p-5">
        <AddTransaction hid={hid} afterSave="reset" />
      </div>
    </div>
  )
}
