import type { CSSProperties } from 'react'
import { Skeleton } from 'antd'
import { Panel } from './Panel'

export function SkeletonBar({
  width = '100%',
  height = 14,
  radius = 6,
  style,
  className = '',
}: {
  width?: number | string
  height?: number | string
  radius?: number | string
  style?: CSSProperties
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`bm-skeleton-shimmer bm-skeleton-bar ${className}`.trim()}
      style={{
        width,
        height,
        borderRadius: radius,
        ...style,
      }}
    />
  )
}

const CHART_BAR_HEIGHTS = [
  [54, 38],
  [72, 46],
  [62, 52],
  [84, 58],
  [68, 44],
  [90, 62],
]

export function SkeletonChart({
  variant = 'bar',
  height = 260,
}: {
  variant?: 'bar' | 'line' | 'donut'
  height?: number
}) {
  if (variant === 'donut') {
    return (
      <div className="bm-skeleton-donut-wrap" style={{ height }} aria-hidden="true">
        <div className="bm-skeleton-donut-ring">
          <SkeletonBar width={64} height={20} />
          <SkeletonBar width={48} height={10} />
        </div>
      </div>
    )
  }

  if (variant === 'line') {
    return (
      <div className="bm-skeleton-chart" style={{ height }} aria-hidden="true">
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            padding: '8px 12px',
            borderBottom: '1px solid var(--bm-border)',
          }}
        >
          <svg viewBox="0 0 360 120" style={{ width: '100%', height: '100%', opacity: 0.65 }}>
            <path
              d="M10 92 Q 70 40, 125 68 T 235 44 T 350 28"
              fill="none"
              stroke="var(--bm-skeleton-bg)"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M10 105 Q 80 78, 145 86 T 255 64 T 350 54"
              fill="none"
              stroke="var(--bm-skeleton-shine)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="bm-skeleton-chart-legend">
          <SkeletonBar width={74} height={11} radius={99} />
          <SkeletonBar width={68} height={11} radius={99} />
        </div>
      </div>
    )
  }

  return (
    <div className="bm-skeleton-chart" style={{ height }} aria-hidden="true">
      <div className="bm-skeleton-chart-bars">
        {CHART_BAR_HEIGHTS.map(([h1, h2], idx) => (
          <div key={idx} className="bm-skeleton-chart-bar-pair">
            <div
              className="bm-skeleton-shimmer bm-skeleton-chart-bar"
              style={{ height: `${h1}%` }}
            />
            <div
              className="bm-skeleton-shimmer bm-skeleton-chart-bar"
              style={{ height: `${h2}%` }}
            />
          </div>
        ))}
      </div>
      <div className="bm-skeleton-chart-legend">
        <SkeletonBar width={78} height={11} radius={99} />
        <SkeletonBar width={68} height={11} radius={99} />
      </div>
    </div>
  )
}

const ROW_WIDTHS = [
  ['66%', '44%'],
  ['78%', '56%'],
  ['58%', '48%'],
  ['72%', '40%'],
]

export function SkeletonList({
  rows = 4,
  showIcon = true,
  showTag = true,
}: {
  rows?: number
  showIcon?: boolean
  showTag?: boolean
}) {
  return (
    <div className="bm-skeleton-list" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => {
        const [titleW, subW] = ROW_WIDTHS[index % ROW_WIDTHS.length]
        return (
          <div key={index} className="bm-skeleton-list-row">
            {showIcon ? <SkeletonBar width={34} height={34} radius={9} style={{ flex: '0 0 auto' }} /> : null}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <SkeletonBar width={titleW} height={13} />
              <SkeletonBar width={subW} height={10} />
            </div>
            {showTag ? <SkeletonBar width={58} height={22} radius={99} style={{ flex: '0 0 auto' }} /> : null}
          </div>
        )
      })}
    </div>
  )
}

export function SkeletonBanner({ metrics = 4 }: { metrics?: number }) {
  return (
    <div className="bm-skeleton-banner" aria-hidden="true">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 220 }}>
        <SkeletonBar width={110} height={10} />
        <SkeletonBar width={180} height={24} />
        <SkeletonBar width={260} height={12} />
      </div>
      <div className="bm-apartment-metrics">
        {Array.from({ length: metrics }).map((_, idx) => (
          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <SkeletonBar width={56} height={10} />
            <SkeletonBar width={74} height={18} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SkeletonMetaGrid({ items = 4 }: { items?: number }) {
  return (
    <div className="bm-meta-grid" aria-hidden="true">
      {Array.from({ length: items }).map((_, idx) => (
        <div key={idx} className="bm-meta-item" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <SkeletonBar width={70} height={10} />
          <SkeletonBar width={idx % 2 === 0 ? 110 : 88} height={15} />
        </div>
      ))}
    </div>
  )
}

export function SkeletonFormFields({
  fields = 4,
  columns = 2,
}: {
  fields?: number
  columns?: 1 | 2
}) {
  return (
    <div
      className="bm-skeleton-form-grid"
      style={{
        gridTemplateColumns: columns === 2 ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
      }}
      aria-hidden="true"
    >
      {Array.from({ length: fields }).map((_, idx) => (
        <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonBar width={idx % 2 === 0 ? '48%' : '58%'} height={12} />
          <Skeleton.Input active block style={{ height: 38 }} />
        </div>
      ))}
    </div>
  )
}

export function DetailPageSkeleton({
  metaItems = 4,
  twoColumn = true,
  withTable = true,
}: {
  metaItems?: number
  twoColumn?: boolean
  withTable?: boolean
}) {
  return (
    <div aria-busy="true" aria-label="Đang tải dữ liệu chi tiết">
      <div className="bm-page-header">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonBar width={220} height={24} />
          <SkeletonBar width={310} height={13} />
        </div>
        <div className="bm-page-actions">
          <Skeleton.Button active style={{ width: 96, height: 36 }} />
          <Skeleton.Button active style={{ width: 120, height: 36 }} />
        </div>
      </div>

      <Panel noPadding>
        <div className="bm-detail-hero" style={{ padding: 16 }}>
          <div className="bm-inline" style={{ gap: 14 }}>
            <SkeletonBar width={52} height={52} radius={13} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <SkeletonBar width={170} height={18} />
              <SkeletonBar width={250} height={12} />
            </div>
          </div>
          <SkeletonBar width={88} height={24} radius={99} />
        </div>
        <SkeletonMetaGrid items={metaItems} />
      </Panel>

      {twoColumn ? (
        <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
          <Panel>
            <Skeleton active title={{ width: '40%' }} paragraph={{ rows: 5 }} />
          </Panel>
          <Panel>
            <SkeletonList rows={4} showIcon={false} />
          </Panel>
        </div>
      ) : null}

      {withTable ? (
        <div style={{ marginTop: 14 }}>
          <Panel>
            <SkeletonList rows={4} showIcon={false} showTag />
          </Panel>
        </div>
      ) : null}
    </div>
  )
}
