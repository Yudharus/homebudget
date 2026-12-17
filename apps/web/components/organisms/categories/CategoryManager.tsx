'use client'
import { useActionState, useEffect, useState } from 'react'
import { FolderTree, Plus, Settings2 } from 'lucide-react'
import { CATEGORY_ICONS, categoryIcon, categoryIconKey, iconEl, subCategoryIconKey } from '@/lib/category-icons'
import { IconTile } from '@/components/atoms/IconTile'
import { IconPicker } from '@/components/molecules/IconPicker'
import { ColorPicker } from '@/components/molecules/ColorPicker'
import { CATEGORY_COLORS, COLOR_LABEL, categoryColorKey, colorClass, subCategoryColorKey } from '@/lib/category-colors'
import { categoryKindLabel } from '@homebudget/shared/labels'
import type { Category, CategoryKind } from '@homebudget/shared/types'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Checkbox } from '@/components/atoms/Checkbox'
import { IconButton } from '@/components/atoms/IconButton'
import { Input } from '@/components/atoms/Input'
import { Dropdown } from '@/components/molecules/Dropdown'
import { Field } from '@/components/molecules/Field'
import { FormStatus } from '@/components/molecules/FormStatus'
import { SegmentedTabs } from '@/components/molecules/SegmentedTabs'
import { Sheet } from '@/components/molecules/Sheet'
import { SubmitButton } from '@/components/molecules/SubmitButton'
import { initialState, type ActionState } from '@/lib/actions/result'
import { cn } from '@/lib/cn'

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>
type Actions = { create: Action; update: Action; remove: Action }

const ICON_OPTIONS = Object.entries(CATEGORY_ICONS).map(([key, Icon]) => ({ key, icon: <Icon strokeWidth={1.75} /> }))
const COLOR_OPTIONS = CATEGORY_COLORS.map((c) => ({ key: c, label: COLOR_LABEL[c], swatchClass: colorClass[c].solid }))

function AddCategorySheet({ householdId, kind, parents, action }: { householdId: string; kind: CategoryKind; parents: Category[]; action: Action }) {
  const [open, setOpen] = useState(false)
  const [parentId, setParentId] = useState('')
  const [state, formAction] = useActionState(action, initialState)
  useEffect(() => { if (state.ok) { setOpen(false); setParentId('') } }, [state])
  return (
    <Sheet open={open} onOpenChange={setOpen} title={`Kategori ${categoryKindLabel[kind].toLowerCase()}`} description="Kategori dua tingkat: induk dan subkategori. Pengeluaran subkategori otomatis masuk ke induknya."
      trigger={<Button size="sm"><Plus aria-hidden size={18} /> Kategori</Button>}>
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="householdId" value={householdId} />
        <input type="hidden" name="kind" value={kind} />
        <Field label="Nama" htmlFor="cat-name" error={state.errors?.name}>
          <Input id="cat-name" name="name" required maxLength={60} />
        </Field>
        <Field label="Induk" htmlFor="cat-parent" hint="Kosongkan untuk membuat kategori induk.">
          <Dropdown id="cat-parent" name="parentId" label="Kategori induk" value={parentId} onValueChange={setParentId} searchPlaceholder="Cari kategori"
            options={[{ value: '', label: 'Tanpa induk (kategori utama)', icon: <FolderTree strokeWidth={1.75} /> },
              ...parents.filter((p) => !p.is_archived).map((p) => ({ value: p.id, label: p.name, icon: iconEl(categoryIcon(p)) }))]} />
        </Field>
        {!parentId && <ColorPicker name="color" label="Warna" options={COLOR_OPTIONS} defaultValue={CATEGORY_COLORS[parents.length % CATEGORY_COLORS.length]} />}
        <IconPicker name="icon" label="Ikon" options={ICON_OPTIONS} defaultValue={kind === 'income' ? 'coins' : kind === 'savings' ? 'piggy' : 'receipt'} />
        {kind === 'expense' && !parentId && (
          <Checkbox name="isEssential" label="Kebutuhan wajib" hint="Dipakai untuk Emergency Fund Planner dan Health Score." />
        )}
        <FormStatus state={state.ok ? initialState : state} />
        <SubmitButton block>Simpan kategori</SubmitButton>
      </form>
    </Sheet>
  )
}

function ManageCategorySheet({ householdId, category, isParent, iconKey, colorKey, actions }: { householdId: string; category: Category; isParent: boolean; iconKey: string; colorKey: string; actions: Actions }) {
  const [open, setOpen] = useState(false)
  const [state, formAction] = useActionState(actions.update, initialState)
  const [delState, delAction] = useActionState(actions.remove, initialState)
  useEffect(() => { if (delState.ok) setOpen(false) }, [delState])
  const hidden = (<><input type="hidden" name="householdId" value={householdId} /><input type="hidden" name="categoryId" value={category.id} /></>)
  return (
    <Sheet open={open} onOpenChange={setOpen} title={category.name} description="Kategori yang sudah dipakai transaksi tidak bisa dihapus; arsipkan agar tersembunyi dari form baru tetapi tetap muncul di laporan lama."
      trigger={<IconButton label={`Kelola ${category.name}`} className="size-9"><Settings2 size={18} strokeWidth={1.75} /></IconButton>}>
      <div className="space-y-5">
        <form action={formAction} className="space-y-3">
          {hidden}
          <input type="hidden" name="op" value="rename" />
          <Field label="Nama" htmlFor={`rn-${category.id}`}>
            <Input id={`rn-${category.id}`} name="name" defaultValue={category.name} required maxLength={60} />
          </Field>
          {isParent && <ColorPicker name="color" label="Warna" options={COLOR_OPTIONS} defaultValue={colorKey} />}
          <IconPicker name="icon" label="Ikon" options={ICON_OPTIONS} defaultValue={iconKey} />
          <SubmitButton variant="secondary">Simpan perubahan</SubmitButton>
        </form>
        {isParent && category.kind === 'expense' && (
          <form action={formAction} className="flex items-center justify-between gap-3 rounded-md bg-bg-100 px-4 py-3">
            {hidden}
            <input type="hidden" name="op" value="essential" />
            <input type="hidden" name="value" value={category.is_essential ? 'false' : 'true'} />
            <span className="text-body-sm">{category.is_essential ? 'Ditandai kebutuhan wajib' : 'Bukan kebutuhan wajib'}</span>
            <SubmitButton variant="ghost" size="sm">{category.is_essential ? 'Hapus tanda' : 'Tandai wajib'}</SubmitButton>
          </form>
        )}
        <FormStatus state={state} />
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <form action={formAction}>
            {hidden}
            <input type="hidden" name="op" value={category.is_archived ? 'unarchive' : 'archive'} />
            <SubmitButton variant="secondary" size="sm">{category.is_archived ? 'Aktifkan kembali' : 'Arsipkan'}</SubmitButton>
          </form>
          <form action={delAction}>
            {hidden}
            <SubmitButton variant="danger" size="sm" pendingText="Menghapus…">Hapus</SubmitButton>
          </form>
        </div>
        <FormStatus state={delState} />
      </div>
    </Sheet>
  )
}

export function CategoryManager({ householdId, categories, actions }: { householdId: string; categories: Category[]; actions: Actions }) {
  const [kind, setKind] = useState<CategoryKind>('expense')
  const [showArchived, setShowArchived] = useState(false)
  const ofKind = categories.filter((c) => c.kind === kind && (showArchived || !c.is_archived))
  const parents = categories.filter((c) => c.kind === kind && !c.parent_id)
  const visibleParents = ofKind.filter((c) => !c.parent_id)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-64 flex-1">
          <SegmentedTabs<CategoryKind> label="Jenis kategori" value={kind} onChange={setKind}
            options={(['expense', 'income', 'savings'] as const).map((k) => ({ value: k, label: categoryKindLabel[k],
              activeClass: k === 'expense' ? 'bg-expense-subtle text-expense' : k === 'income' ? 'bg-primary-subtle text-income' : 'bg-cat-lavender-subtle text-cat-lavender' }))} />
        </div>
        <AddCategorySheet householdId={householdId} kind={kind} parents={parents} action={actions.create} />
      </div>
      <Checkbox label="Tampilkan kategori yang diarsipkan" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-bg-100">
        {visibleParents.map((p) => {
          const subs = ofKind.filter((c) => c.parent_id === p.id)
          return (
            <li key={p.id} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <IconTile icon={CATEGORY_ICONS[categoryIconKey(p)]} colorClass={colorClass[categoryColorKey(p)].tile} size="md" />
                <span className={cn('flex-1 text-body-strong', p.is_archived && 'text-ink-subtle line-through')}>{p.name}</span>
                {p.is_essential && <Badge tone="primary">Wajib</Badge>}
                {p.is_archived && <Badge>Arsip</Badge>}
                <ManageCategorySheet householdId={householdId} category={p} isParent iconKey={categoryIconKey(p)} colorKey={categoryColorKey(p)} actions={actions} />
              </div>
              {subs.length > 0 && (
                <ul className="mt-2 ml-5 border-l border-line pl-5">
                  {subs.map((s) => (
                    <li key={s.id} className="flex items-center gap-3">
                      <IconTile icon={CATEGORY_ICONS[subCategoryIconKey(s, p)]} colorClass={colorClass[subCategoryColorKey(s, p)].tile} size="sm" />
                      <span className={cn('flex-1 text-body-sm text-ink-muted', s.is_archived && 'line-through')}>{s.name}</span>
                      {s.is_archived && <Badge>Arsip</Badge>}
                      <ManageCategorySheet householdId={householdId} category={s} isParent={false} iconKey={subCategoryIconKey(s, p)} colorKey={subCategoryColorKey(s, p)} actions={actions} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
        {!visibleParents.length && <li className="px-4 py-8 text-center text-body-sm text-ink-muted">Belum ada kategori {categoryKindLabel[kind].toLowerCase()}.</li>}
      </ul>
    </div>
  )
}
