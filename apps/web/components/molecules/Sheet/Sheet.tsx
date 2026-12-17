'use client'
import { Drawer } from 'vaul'
import { SheetContext, useInSheet } from '@/lib/sheet-context'

/** Bottom sheet (Vaul). Di desktop tampil sebagai panel tengah dengan lebar terbatas. */
export function Sheet({ open, onOpenChange, title, description, children, trigger }: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  trigger?: React.ReactNode
}) {
  const nested = useInSheet()
  const Root = nested ? Drawer.NestedRoot : Drawer.Root
  return (
    <Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Drawer.Trigger asChild>{trigger}</Drawer.Trigger>}
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <Drawer.Content
          aria-describedby={description ? undefined : undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-xl border border-line bg-bg-200 shadow-sheet outline-none"
        >
          <div aria-hidden className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-line-strong" />
          <div className="px-5 pt-3 pb-1">
            <Drawer.Title className="text-h2">{title}</Drawer.Title>
            {description ? (
              <Drawer.Description className="text-body-sm text-ink-muted">{description}</Drawer.Description>
            ) : (
              <Drawer.Description className="sr-only">{title}</Drawer.Description>
            )}
          </div>
          <div className="overflow-y-auto px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <SheetContext.Provider value>{children}</SheetContext.Provider>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Root>
  )
}
