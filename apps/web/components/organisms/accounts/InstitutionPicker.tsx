'use client'
import { useMemo, useState } from 'react'
import { Building2, Plus } from 'lucide-react'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'
import { AccountCard } from '@/components/molecules/AccountCard'
import { ColorPicker } from '@/components/molecules/ColorPicker'
import { Dropdown, type DropdownOption } from '@/components/molecules/Dropdown'
import { Field } from '@/components/molecules/Field'
import { CATEGORY_COLORS, COLOR_LABEL, colorClass, type CategoryColor } from '@/lib/category-colors'
import { CARD_PALETTE, INSTITUTIONS, INSTITUTION_KIND_LABEL, cardBrand, matchInstitution, type InstitutionKind } from '@/lib/institution-brands'

const swatch = (bg: string) => <span aria-hidden className="block size-4 rounded-[4px] ring-1 ring-black/10" style={{ background: bg }} />
const COLOR_OPTIONS = CATEGORY_COLORS.map((c) => ({ key: c, label: COLOR_LABEL[c], swatchClass: colorClass[c].solid }))

/**
 * Pilih institusi dari daftar yang dikenali (warna kartu otomatis), atau tambah institusi sendiri
 * (mis. bank daerah/koperasi) beserta warna kartunya. Mengirim field `institution` dan `color`.
 */
export function InstitutionPicker({ id, defaultInstitution, defaultColor, customInstitutions = [], onKindChange, error }: {
  id: string
  defaultInstitution?: string | null
  defaultColor?: string | null
  /** Institusi buatan sendiri yang sudah dipakai di household ini. */
  customInstitutions?: string[]
  /** Dipanggil saat memilih institusi yang dikenali, untuk menyarankan jenis rekening. */
  onKindChange?: (kind: InstitutionKind) => void
  error?: string
}) {
  const initialKey = matchInstitution(defaultInstitution)
  const [value, setValue] = useState(initialKey ? INSTITUTIONS[initialKey].label : (defaultInstitution ?? ''))
  const [customs, setCustoms] = useState<string[]>(() => {
    const list = customInstitutions.filter((c) => c && !matchInstitution(c))
    if (defaultInstitution && !initialKey && !list.includes(defaultInstitution)) list.push(defaultInstitution)
    return list
  })
  const [color, setColor] = useState<string>(defaultColor ?? '')
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState<CategoryColor>('periwinkle')
  const [nameError, setNameError] = useState<string>()

  const options = useMemo<DropdownOption[]>(() => {
    const known = Object.values(INSTITUTIONS)
    const groups = (['bank', 'e_wallet', 'investment'] as InstitutionKind[]).flatMap((k) =>
      known.filter((i) => i.kind === k).map((i) => ({ value: i.label, label: i.label, icon: swatch(i.base), group: INSTITUTION_KIND_LABEL[k] })))
    return [
      { value: '', label: 'Tanpa institusi', icon: <Building2 strokeWidth={1.75} />, meta: 'Mis. uang tunai' },
      ...customs.map((c) => ({ value: c, label: c, icon: <Building2 strokeWidth={1.75} />, group: 'Institusi lain' })),
      ...groups,
    ]
  }, [customs])

  function choose(v: string) {
    setValue(v)
    const key = matchInstitution(v)
    if (key) { setColor(''); onKindChange?.(INSTITUTIONS[key].kind) }
  }

  function startAdding(query = '') {
    setNewName(query)
    setNameError(undefined)
    setAdding(true)
  }

  function confirmAdd() {
    const name = newName.trim().replace(/\s+/g, ' ')
    if (name.length < 2 || name.length > 60) { setNameError('Nama institusi 2–60 karakter'); return }
    const key = matchInstitution(name)
    if (key) {
      // Sudah ada di daftar: pakai yang dikenali agar warna kartunya otomatis.
      choose(INSTITUTIONS[key].label)
    } else {
      if (!customs.some((c) => c.toLowerCase() === name.toLowerCase())) setCustoms((l) => [name, ...l])
      setValue(customs.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name)
      setColor(newColor)
    }
    setAdding(false)
  }

  const knownKey = matchInstitution(value)
  return (
    <div className="space-y-2">
      <Field label="Institusi" htmlFor={id} error={error} hint={knownKey ? 'Warna kartu mengikuti warna khas institusi.' : undefined}>
        <Dropdown id={id} label="Pilih institusi" placeholder="Pilih bank / dompet digital" searchPlaceholder="Cari institusi"
          options={options} value={value} onValueChange={choose} onCreate={startAdding} createLabel="Tambah institusi" />
      </Field>
      <input type="hidden" name="institution" value={value} />
      <input type="hidden" name="color" value={knownKey ? '' : color} />

      {!adding ? (
        <button type="button" onClick={() => startAdding()} className="inline-flex items-center gap-1.5 rounded-sm text-label text-primary-ink hover:underline">
          <Plus aria-hidden size={16} strokeWidth={2} /> Tambah institusi
        </button>
      ) : (
        <div className="space-y-3 rounded-lg border border-line bg-bg-100 p-3">
          <p className="text-body-strong">Tambah institusi</p>
          <Field label="Nama institusi" htmlFor={`${id}-new`} error={nameError} hint="Mis. Maybank Syariah, BPR Sejahtera, Koperasi Karyawan.">
            <Input leadingIcon={Building2} id={`${id}-new`} value={newName} autoFocus maxLength={60}
              onChange={(e) => { setNewName(e.target.value); setNameError(undefined) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); confirmAdd() } }} />
          </Field>
          {matchInstitution(newName) ? (
            <p className="text-caption text-ink-muted">“{INSTITUTIONS[matchInstitution(newName)!].label}” sudah ada di daftar, warna kartunya dipakai otomatis.</p>
          ) : (
            <div className="grid items-center gap-3 sm:grid-cols-[1fr_180px]">
              <ColorPicker name="_newColor" label="Warna kartu" options={COLOR_OPTIONS} defaultValue={newColor} onChange={(k) => setNewColor(k as CategoryColor)} />
              <AccountCard name={newName.trim() || 'Nama institusi'} institution={null} typeLabel="Bank" typeIcon={Building2}
                mono={null} balance={0} brand={cardBrand({ institution: null, name: '', accountType: 'bank', color: newColor })} className="text-[0.8em]" />
            </div>
          )}
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={confirmAdd}>Pakai institusi ini</Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Batal</Button>
          </div>
        </div>
      )}
      {!knownKey && value && color && !adding && (
        <p className="flex items-center gap-2 text-caption text-ink-muted">{swatch(CARD_PALETTE[color as CategoryColor] ?? CARD_PALETTE.sage)} Warna kartu: {COLOR_LABEL[color as CategoryColor] ?? color}</p>
      )}
    </div>
  )
}
