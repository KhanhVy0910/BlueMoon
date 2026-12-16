import type { ReactNode } from 'react'
import { Sparkline } from './Charts'
import { SkeletonBar } from './Skeletons'
import { useLightTheme } from '../lib/lightTheme'

const lightPalette: Record<string, { bg: string; color: string }> = {
  orange: { bg: 'rgba(243, 185, 79, 0.15)', color: '#E3A532' },
  teal: { bg: 'rgba(37, 197, 217, 0.13)', color: '#25C5D9' },
  blue: { bg: 'rgba(49, 85, 217, 0.10)', color: '#3155D9' },
  green: { bg: 'rgba(53, 185, 139, 0.13)', color: '#35B98B' },
  red: { bg: 'rgba(238, 113, 130, 0.13)', color: '#EE7182' },
  amber: { bg: 'rgba(243, 185, 79, 0.15)', color: '#F3B94F' },
}

const darkPalette: Record<string, { bg: string; color: string }> = {
  orange: { bg: 'rgba(245, 193, 94, 0.16)', color: '#F5C15E' },
  teal: { bg: 'rgba(37, 197, 217, 0.16)', color: '#25C5D9' },
  blue: { bg: 'rgba(91, 140, 255, 0.18)', color: '#5B8CFF' },
  green: { bg: 'rgba(53, 201, 154, 0.16)', color: '#35C99A' },
  red: { bg: 'rgba(244, 122, 138, 0.16)', color: '#F47A8A' },
  amber: { bg: 'rgba(245, 193, 94, 0.16)', color: '#F5C15E' },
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
  tone?: keyof typeof lightPalette
  spark?: number[]
  trend?: ReactNode
  loading?: boolean
  onClick?: () => void
}) {
  const { lightsOn } = useLightTheme()
  const palette = lightsOn ? lightPalette : darkPalette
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
