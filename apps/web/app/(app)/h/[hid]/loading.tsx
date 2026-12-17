export default function Loading() {
  return (
    <div className="space-y-4" aria-busy aria-label="Memuat">
      <div className="h-36 animate-pulse rounded-xl bg-bg-100" />
      <div className="grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-bg-100" />)}
      </div>
      <div className="h-64 animate-pulse rounded-lg bg-bg-100" />
    </div>
  )
}
