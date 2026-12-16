import type { ReactNode } from 'react'
import { Sparkline } from './Charts'
import { SkeletonBar } from './Skeletons'

const palette: Record<string, { bg: string; color: string }> = {
  orange: { bg: 'rgba(241, 164, 92, 0.14)', color: '#F1A45C' },
  teal: { bg: 'rgba(82, 153, 232, 0.12)', color: '#5299E8' },
  blue: { bg: 'rgba(79, 42, 232, 0.10)', color: '#4F2AE8' },
  green: { bg: 'rgba(36, 180, 126, 0.12)', color: '#24B47E' },
  red: { bg: 'rgba(235, 107, 121, 0.12)', color: '#EB6B79' },
  amber: { bg: 'rgba(243, 184, 71, 0.14)', color: '#F3B847' },
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  tone = 'orange',
  spark,
  trend,
  loading = false,
  onClick,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon: ReactNode
  tone?: keyof typeof palette
  spark?: number[]
  trend?: ReactNode
  loading?: boolean
  onClick?: () => void
}) {
  const colors = palette[tone] ?? palette.orange
  return (
    <div
      className="bm-panel bm-kpi"
      onClick={!loading ? onClick : undefined}
      role={!loading && onClick ? 'button' : undefined}
      tabIndex={!loading && onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (!loading && onClick && (event.key === 'Enter' || event.key === ' ')) onClick()
      }}
      aria-busy={loading || undefined}
    >
      <div className="bm-kpi-top">
        <span className="bm-kpi-label">{label}</span>
        <span className="bm-kpi-icon" style={{ background: colors.bg, color: colors.color }}>
          {icon}
        </span>
      </div>
      <div className="bm-kpi-value">
        {loading ? <SkeletonBar width="56%" height={26} /> : <span className="bm-skeleton-reveal">{value}</span>}
      </div>
      <div className="bm-kpi-bottom">
        <div className="bm-kpi-sub" style={loading ? { width: '70%' } : undefined}>
          {loading ? <SkeletonBar width="86%" height={12} /> : sub}
        </div>
        {loading ? (
          spark !== undefined || trend !== undefined ? (
            <SkeletonBar width={68} height={22} radius={99} />
          ) : null
        ) : spark && spark.length > 1 ? (
          <div className="bm-sparkline bm-skeleton-reveal">
            <Sparkline data={spark} color={colors.color} />
          </div>
        ) : trend ? (
          <div className="bm-kpi-trend bm-skeleton-reveal" style={{ background: colors.bg, color: colors.color }}>
            {trend}
          </div>
        ) : null}
      </div>
    </div>
  )
}
