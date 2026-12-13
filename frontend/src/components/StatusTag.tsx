import { Tag } from 'antd'
import { statusColors, statusLabels } from '../lib/format'

export function StatusTag({ status, label }: { status?: string | null; label?: string }) {
  if (!status) return <span className="bm-muted">—</span>
  return (
    <Tag color={statusColors[status] ?? 'default'} style={{ marginInlineEnd: 0 }}>
      {label ?? statusLabels[status] ?? status}
    </Tag>
  )
}
