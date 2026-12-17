'use client'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatRupiah } from '@homebudget/shared/rupiah'

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)']

/** Donut alokasi per kategori induk. Selalu disertai legenda berlabel (warna bukan satu-satunya penanda). */
export function AllocationDonut({ data }: { data: { name: string; value: number; color?: string }[] }) {
  const items = data.filter((d) => d.value > 0)
  if (!items.length) return null
  const top = items.slice(0, 5)
  const rest = items.slice(5).reduce((s, d) => s + d.value, 0)
  const series = (rest > 0 ? [...top, { name: 'Lainnya', value: rest, color: 'var(--line-strong)' }] : top).map((d, i) => ({ ...d, fill: d.color ?? COLORS[i % COLORS.length] }))
  return (
    // Tata letak mengikuti lebar kartu (container query), bukan lebar layar: di kolom sempit donut di atas legenda.
    <div className="@container w-full min-w-0">
    <div className="flex flex-col items-center gap-4 @md:flex-row">
      <div className="size-44 shrink-0" role="img" aria-label="Diagram alokasi anggaran per kategori">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={series} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="100%" stroke="var(--bg-100)" strokeWidth={2} isAnimationActive animationDuration={600} animationEasing="ease-out">
              {series.map((d, i) => <Cell key={i} fill={d.fill} />)}
            </Pie>
            <Tooltip
              formatter={(v) => formatRupiah(Number(v))}
              contentStyle={{ background: 'var(--bg-200)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)' }}
              itemStyle={{ color: 'var(--ink)' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {series.map((d, i) => (
          <li key={d.name} className="flex min-w-0 items-center gap-2 text-body-sm" title={`${d.name}: ${formatRupiah(d.value)}`}>
            <span aria-hidden className="size-3 shrink-0 rounded-sm" style={{ background: d.fill }} />
            <span className="min-w-0 flex-1 truncate text-ink-muted">{d.name}</span>
            <span className="shrink-0 whitespace-nowrap tabular text-ink">{formatRupiah(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
    </div>
  )
}
