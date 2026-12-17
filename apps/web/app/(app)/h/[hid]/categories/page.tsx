import { SectionHeader } from '@/components/molecules/SectionHeader'
import { CategoryManager } from '@/components/organisms/categories/CategoryManager'
import { createCategory, deleteCategory, updateCategory } from '@/lib/actions/categories'
import { getCategories } from '@/lib/data'
import { Tags } from 'lucide-react'

export const metadata = { title: 'Kategori' }

export default async function CategoriesPage({ params }: { params: Promise<{ hid: string }> }) {
  const { hid } = await params
  const categories = await getCategories(hid)
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <SectionHeader as="h1" icon={<Tags />} iconClass="text-cat-peach" title="Kategori & subkategori" description="Total subkategori otomatis masuk ke kategori induk. Kebutuhan wajib diatur di kategori induk." />
      <CategoryManager householdId={hid} categories={categories} actions={{ create: createCategory, update: updateCategory, remove: deleteCategory }} />
    </div>
  )
}
