import { Tag } from 'antd'
import { statusColors, statusLabels } from '../lib/format'

const toneByColor: Record<string, string> = {
  success: 'success',
  warning: 'warning',
  warning2: 'pending',
  error: 'danger',
  processing: 'info',
  blue: 'info',
  default: 'muted',
}

export function StatusTag({ status, label }: { status?: string | null; label?: string }) {
  if (!status) return <span className="bm-muted">—</span>
  const tone = toneByColor[statusColors[status] ?? 'default'] ?? 'muted'
  return (
    <Tag className={`bm-status-tag is-${tone}`} style={{ marginInlineEnd: 0 }}>
      {label ?? statusLabels[status] ?? status}
    </Tag>
  )
}
