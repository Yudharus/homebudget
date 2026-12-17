'use client'
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatRupiah, formatRupiahShort } from '@homebudget/shared/rupiah'

const tooltipStyle = { background: 'var(--bg-200)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)' }

/** Anggaran (batang samar) vs realisasi (batang warna kategori) per kategori induk. */
export function BudgetVsActualChart({ data }: { data: { name: string; planned: number; actual: number; color: string }[] }) {
  if (!data.length) return null
  const h = Math.max(180, data.length * 44)
  return (
    <div className="w-full" style={{ height: h }} role="img" aria-label={`Anggaran vs realisasi: ${data.map((d) => `${d.name} ${formatRupiah(d.actual)} dari ${formatRupiah(d.planned)}`).join('; ')}`}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }} barGap={-14} barCategoryGap={12}>
          <CartesianGrid stroke="var(--line)" horizontal={false} />
          <XAxis type="number" tickFormatter={formatRupiahShort} tick={{ fill: 'var(--ink-subtle)', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={136} tick={{ fill: 'var(--ink-muted)', fontSize: 12 }} axisLine={false} tickLine={false}
            tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)} />
          <Tooltip formatter={(v, n) => [formatRupiah(Number(v)), n]} contentStyle={tooltipStyle} itemStyle={{ color: 'var(--ink)' }} labelStyle={{ color: 'var(--ink-muted)' }} cursor={{ fill: 'var(--bg-300)', opacity: 0.4 }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: 'var(--ink-muted)' }} />
          <Bar dataKey="planned" name="Anggaran" fill="var(--ink-subtle)" fillOpacity={0.3} radius={6} barSize={14} isAnimationActive animationDuration={600} animationEasing="ease-out" />
          <Bar dataKey="actual" name="Terpakai" radius={6} barSize={14} isAnimationActive animationDuration={600} animationEasing="ease-out" fill="var(--primary)">
            {data.map((d) => <Cell key={d.name} fill={d.actual > d.planned ? 'var(--danger)' : d.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
