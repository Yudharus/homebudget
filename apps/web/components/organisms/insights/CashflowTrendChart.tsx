'use client'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatRupiah, formatRupiahShort } from '@homebudget/shared/rupiah'

export type CashflowPoint = { label: string; income: number; spent: number; net: number }

const tooltipStyle = { background: 'var(--bg-200)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)' }

/** Tren pemasukan vs pengeluaran per periode (data dari v_period_summary), garis = selisih. */
export function CashflowTrendChart({ data }: { data: CashflowPoint[] }) {
  if (data.length === 0) return null
  return (
    <div className="h-64 w-full" role="img" aria-label={`Tren arus kas: ${data.map((d) => `${d.label} masuk ${formatRupiah(d.income)}, keluar ${formatRupiah(d.spent)}`).join('; ')}`}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={4}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: 'var(--ink-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={formatRupiahShort} tick={{ fill: 'var(--ink-subtle)', fontSize: 11 }} axisLine={false} tickLine={false} width={56} />
          <Tooltip formatter={(v, n) => [formatRupiah(Number(v)), n]} contentStyle={tooltipStyle} itemStyle={{ color: 'var(--ink)' }} labelStyle={{ color: 'var(--ink-muted)' }} cursor={{ fill: 'var(--bg-300)', opacity: 0.5 }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: 'var(--ink-muted)' }} />
          <Bar dataKey="income" name="Pemasukan" fill="var(--income)" radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive animationDuration={600} animationEasing="ease-out" />
          <Bar dataKey="spent" name="Pengeluaran" fill="var(--expense)" radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive animationDuration={600} animationEasing="ease-out" />
          <Line dataKey="net" name="Selisih" type="monotone" stroke="var(--cat-sky)" strokeWidth={2} dot={{ r: 3, fill: 'var(--cat-sky)' }} isAnimationActive animationDuration={600} animationEasing="ease-out" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
