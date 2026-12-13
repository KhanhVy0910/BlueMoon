import type { ReactNode } from 'react'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="bm-page-header">
      <div>
        <h1 className="bm-page-title">{title}</h1>
        {subtitle ? <p className="bm-page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="bm-page-actions">{actions}</div> : null}
    </div>
  )
}
