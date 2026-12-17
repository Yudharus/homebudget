import { AddTransaction } from '../../add/AddTransaction'
import { AddSheet } from './AddSheet'

export default async function AddModal({ params }: { params: Promise<{ hid: string }> }) {
  const { hid } = await params
  return (
    <AddSheet>
      <AddTransaction hid={hid} afterSave="back" />
    </AddSheet>
  )
}
