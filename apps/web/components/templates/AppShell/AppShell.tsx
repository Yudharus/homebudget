/** Kerangka aplikasi. Mobile: TopBar + BottomNav; desktop (md+): SideNav tetap di kiri dengan konten lebar. */
export function AppShell({ sideNav, topBar, bottomNav, children }: {
  sideNav: React.ReactNode
  topBar: React.ReactNode
  bottomNav: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="min-h-dvh md:pl-side-nav">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-side-nav border-r border-glass-border surface-nav md:block">{sideNav}</aside>
      {topBar}
      <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-[calc(var(--bottom-nav)+env(safe-area-inset-bottom)+24px)] md:px-8 md:py-8">
        {children}
      </main>
      {bottomNav}
    </div>
  )
}
