export function SectionHeader({ title, description, action, icon, iconClass = 'text-ink-muted', as: Tag = 'h2' }: { title: string; description?: string; action?: React.ReactNode; icon?: React.ReactNode; iconClass?: string; as?: 'h1' | 'h2' | 'h3' }) {
  const size = Tag === 'h1' ? 'text-h1' : Tag === 'h2' ? 'text-h3 md:text-h2' : 'text-h3'
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <Tag className={`${size} flex items-center gap-2`}>
          {icon && <span aria-hidden className={`flex [&_svg]:size-5 ${iconClass}`}>{icon}</span>}
          {title}
        </Tag>
        {description && <p className="mt-0.5 text-body-sm text-ink-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
