import type { ReactNode } from 'react'
import { Drawer, Tabs } from 'antd'

export function DetailLayer({
  open,
  onClose,
  title,
  subtitle,
  status,
  width = 560,
  footer,
  children,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: ReactNode
  status?: ReactNode
  width?: number
  footer?: ReactNode
  children?: ReactNode
}) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      size={width}
      className="bm-detail-layer"
      destroyOnHidden
      title={
        <div className="bm-detail-title-wrap">
          <div className="bm-detail-title">{title}</div>
          {subtitle ? <div className="bm-detail-subtitle">{subtitle}</div> : null}
        </div>
      }
      extra={status}
      footer={footer ? <div className="bm-detail-footer">{footer}</div> : undefined}
    >
      {children}
    </Drawer>
  )
}

export function DetailGrid({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <div className="bm-detail-grid">
      {items.map((item) => (
        <div className="bm-detail-field" key={item.label}>
          <span className="bm-detail-field-label">{item.label}</span>
          <span className="bm-detail-field-value">
            {item.value === null || item.value === undefined || item.value === '' ? '—' : item.value}
          </span>
        </div>
      ))}
    </div>
  )
}

export function DetailTabs({
  items,
  defaultActiveKey,
}: {
  items: { key: string; label: string; children: ReactNode }[]
  defaultActiveKey?: string
}) {
  return (
    <Tabs
      className="bm-detail-tabs"
      defaultActiveKey={defaultActiveKey ?? items[0]?.key}
      items={items}
    />
  )
}

export function DetailStats({ items }: { items: { label: string; value: ReactNode; tone?: 'default' | 'danger' | 'success' }[] }) {
  return (
    <div className="bm-detail-stats">
      {items.map((item) => (
        <div className={`bm-detail-stat${item.tone && item.tone !== 'default' ? ` is-${item.tone}` : ''}`} key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  )
}
