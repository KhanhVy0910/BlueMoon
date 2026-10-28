import type { ReactNode } from 'react'
import { Sparkline } from './Charts'

const palette: Record<string, { bg: string; color: string }> = {
  orange: { bg: '#FFF0E9', color: '#F46B35' },
  teal: { bg: '#E5F4F4', color: '#0F5964' },
  blue: { bg: '#EAF2FE', color: '#3986E8' },
  green: { bg: '#E8F7F1', color: '#18A66A' },
  red: { bg: '#FDEDED', color: '#E45151' },
  amber: { bg: '#FEF5E7', color: '#D88A12' },
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  tone = 'orange',
  spark,
  trend,
  onClick,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon: ReactNode
  tone?: keyof typeof palette
  spark?: number[]
  trend?: ReactNode
  onClick?: () => void
}) {
  const colors = palette[tone] ?? palette.orange
  return (
    <div
      className="bm-panel bm-kpi"
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (onClick && (event.key === 'Enter' || event.key === ' ')) onClick()
      }}
    >
      <div className="bm-kpi-top">
        <span className="bm-kpi-label">{label}</span>
        <span className="bm-kpi-icon" style={{ background: colors.bg, color: colors.color }}>
          {icon}
        </span>
      </div>
      <div className="bm-kpi-value">{value}</div>
      <div className="bm-kpi-bottom">
        <div className="bm-kpi-sub">{sub}</div>
        {spark && spark.length > 1 ? (
          <div className="bm-sparkline">
            <Sparkline data={spark} color={colors.color} />
          </div>
        ) : trend ? (
          <div className="bm-kpi-trend" style={{ background: colors.bg, color: colors.color }}>
            {trend}
          </div>
        ) : null}
      </div>
    </div>
  )
}
