import type { ReactNode } from 'react'

export function Panel({
  title,
  subtitle,
  extra,
  children,
  className = '',
  bodyClassName = 'bm-panel-body',
  noPadding = false,
}: {
  title?: ReactNode
  subtitle?: ReactNode
  extra?: ReactNode
  children?: ReactNode
  className?: string
  bodyClassName?: string
  noPadding?: boolean
}) {
  return (
    <section className={`bm-panel ${className}`}>
      {title || extra ? (
        <div className="bm-panel-head">
          <div>
            {title ? <h3 className="bm-panel-title">{title}</h3> : null}
            {subtitle ? <p className="bm-panel-subtitle">{subtitle}</p> : null}
          </div>
          {extra}
        </div>
      ) : null}
      <div className={noPadding ? 'bm-panel-tight' : bodyClassName}>{children}</div>
    </section>
  )
}
