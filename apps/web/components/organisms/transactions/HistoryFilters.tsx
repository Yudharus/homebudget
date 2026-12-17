import { Select } from '@/components/atoms/Select'
import { Button, ButtonLink } from '@/components/atoms/Button'
import { Checkbox } from '@/components/atoms/Checkbox'

type Opt = { id: string; name: string }

/** Filter riwayat via query string (GET), sehingga tautan filter bisa dibagikan dan tombol back berfungsi. */
export function HistoryFilters({ basePath, periods, accounts, categories, values }: {
  basePath: string
  periods: Opt[]
  accounts: Opt[]
  categories: { id: string; name: string; children: Opt[] }[]
  values: { period?: string; account?: string; category?: string; type?: string; voided?: boolean }
}) {
  return (
    <form method="get" action={basePath} className="grid gap-3 rounded-lg border border-line bg-bg-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="space-y-1"><span className="text-label text-ink-muted">Periode</span>
        <Select name="period" defaultValue={values.period ?? ''}>
          <option value="">Semua periode</option>
          {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </label>
      <label className="space-y-1"><span className="text-label text-ink-muted">Rekening</span>
        <Select name="account" defaultValue={values.account ?? ''}>
          <option value="">Semua rekening</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
      </label>
      <label className="space-y-1"><span className="text-label text-ink-muted">Kategori</span>
        <Select name="category" defaultValue={values.category ?? ''}>
          <option value="">Semua kategori</option>
          {categories.map((g) => (
            <optgroup key={g.id} label={g.name}>
              <option value={g.id}>{g.name} (semua)</option>
              {g.children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          ))}
        </Select>
      </label>
      <label className="space-y-1"><span className="text-label text-ink-muted">Jenis</span>
        <Select name="type" defaultValue={values.type ?? ''}>
          <option value="">Semua jenis</option>
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
          <option value="transfer">Transfer</option>
          <option value="refund">Refund</option>
          <option value="adjustment">Penyesuaian</option>
        </Select>
      </label>
      <div className="flex flex-col justify-end gap-2">
        <Checkbox name="voided" label="Tampilkan yang dibatalkan" defaultChecked={values.voided} />
        <div className="flex gap-2">
          <Button type="submit" variant="secondary" size="sm" className="flex-1">Terapkan</Button>
          <ButtonLink href={basePath} variant="ghost" size="sm">Reset</ButtonLink>
        </div>
      </div>
    </form>
  )
}
