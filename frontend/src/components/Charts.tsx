import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { compactNumber, money } from '../lib/format'
import { useLightTheme } from '../lib/lightTheme'

export const CHART_COLORS = ['#4F2AE8', '#8873ED', '#5299E8', '#24B47E', '#F3B847', '#EB6B79', '#F1A45C', '#A0A3B1']

const SEMANTIC = {
  primary: '#4F2AE8',
  secondary: '#8873ED',
  success: '#24B47E',
  warning: '#F3B847',
  danger: '#EB6B79',
  info: '#5299E8',
  pending: '#F1A45C',
  muted: '#A0A3B1',
}

function getChartTheme(lightsOn: boolean) {
  return {
    gridStroke: lightsOn ? '#ECEEF4' : '#272A3A',
    tickFill: lightsOn ? '#777B8B' : '#A9ADC0',
    legendColor: lightsOn ? '#777B8B' : '#A9ADC0',
    barCursor: { fill: lightsOn ? 'rgba(79, 42, 232, 0.05)' : 'rgba(255, 255, 255, 0.05)' },
    lineCursor: { stroke: lightsOn ? '#ECEEF4' : '#2A2D3D', strokeWidth: 1 },
    tooltipStyle: lightsOn
      ? {
          borderRadius: 10,
          backgroundColor: '#FFFFFF',
          borderColor: '#ECEEF4',
          color: '#20212B',
          fontSize: 12,
          boxShadow: '0 8px 24px rgba(32, 33, 43, 0.08)',
        }
      : {
          borderRadius: 10,
          backgroundColor: '#171925',
          borderColor: '#272A3A',
          color: '#F4F5FA',
          fontSize: 12,
          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.45)',
        },
    tooltipItemStyle: lightsOn ? undefined : { color: '#F4F5FA' },
    tooltipLabelStyle: lightsOn ? undefined : { color: '#A9ADC0', fontWeight: 600 },
  }
}

export function Sparkline({ data, color = '#4F2AE8' }: { data: number[]; color?: string }) {
  const points = data.map((value) => ({ value }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={1.8}
          fill={color}
          fillOpacity={0.1}
          isAnimationActive={false}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function ProgressBar({
  label,
  value,
  max = 100,
  percent,
  color = SEMANTIC.primary,
  suffix,
}: {
  label: string
  value?: number | string
  max?: number
  percent?: number
  color?: string
  suffix?: string
}) {
  const computed = percent !== undefined
    ? percent
    : max > 0
      ? ((Number(value) || 0) / max) * 100
      : 0
  const clamped = Math.max(0, Math.min(100, computed))
  return (
    <div className="bm-progress-item">
      <div className="bm-progress-head">
        <span>{label}</span>
        <strong>
          {value !== undefined ? `${value}${suffix ?? ''}${max !== 100 ? ` / ${max}${suffix ?? ''}` : ''}` : `${clamped.toFixed(0)}%`}
        </strong>
      </div>
      <div className="bm-progress-track">
        <div className="bm-progress-fill" style={{ width: `${clamped}%`, background: color }} />
      </div>
    </div>
  )
}

export { SEMANTIC as CHART_SEMANTIC }

export function RevenueCostChart({
  data,
  height = 272,
}: {
  data: { label: string; revenue: number; cost: number }[]
  height?: number
}) {
  const { lightsOn } = useLightTheme()
  const ct = getChartTheme(lightsOn)

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 6, left: -12, bottom: 0 }} barGap={5}>
        <CartesianGrid stroke={ct.gridStroke} vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: ct.tickFill, fontSize: 11 }} />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fill: ct.tickFill, fontSize: 10 }}
          tickFormatter={(value) => compactNumber(Number(value))}
        />
        <Tooltip
          cursor={ct.barCursor}
          formatter={(value: unknown, name: unknown) => [money(Number(value)), String(name)]}
          contentStyle={ct.tooltipStyle}
          itemStyle={ct.tooltipItemStyle}
          labelStyle={ct.tooltipLabelStyle}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: ct.legendColor }} iconType="circle" iconSize={7} />
        <Bar dataKey="revenue" name="Doanh thu" fill="#4F2AE8" radius={[4, 4, 0, 0]} maxBarSize={30} />
        <Bar dataKey="cost" name="Chi phí" fill="#8873ED" radius={[4, 4, 0, 0]} maxBarSize={30} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function DonutChart({
  data,
  total,
  centerLabel = 'Tổng cộng',
  height = 230,
  moneyFormat = true,
}: {
  data: { name: string; value: number; color?: string }[]
  total?: number
  centerLabel?: string
  height?: number
  moneyFormat?: boolean
}) {
  const { lightsOn } = useLightTheme()
  const ct = getChartTheme(lightsOn)
  const sum = total ?? data.reduce((acc, item) => acc + item.value, 0)

  return (
    <div className="bm-donut-wrap" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="64%"
            outerRadius="86%"
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={entry.color ?? CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: unknown, name: unknown) => [
              moneyFormat ? money(Number(value)) : compactNumber(Number(value)),
              String(name),
            ]}
            contentStyle={ct.tooltipStyle}
            itemStyle={ct.tooltipItemStyle}
            labelStyle={ct.tooltipLabelStyle}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="bm-donut-center">
        <strong>{moneyFormat ? compactNumber(sum) : compactNumber(sum)}</strong>
        <span>{centerLabel}</span>
      </div>
    </div>
  )
}

export function ReportChart({
  labels,
  series,
  height = 280,
  type = 'bar',
  moneyFormat = true,
}: {
  labels: string[]
  series: { name: string; data: number[] }[]
  height?: number
  type?: 'bar' | 'line'
  moneyFormat?: boolean
}) {
  const { lightsOn } = useLightTheme()
  const ct = getChartTheme(lightsOn)

  const data = labels.map((label, index) => {
    const row: Record<string, string | number> = { label }
    series.forEach((item) => {
      row[item.name] = item.data[index] ?? 0
    })
    return row
  })

  const tooltipFormatter = (value: unknown, name: unknown) => [
    moneyFormat ? money(Number(value)) : compactNumber(Number(value)),
    String(name),
  ]

  if (type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid stroke={ct.gridStroke} vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: ct.tickFill, fontSize: 10.5 }} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: ct.tickFill, fontSize: 10 }}
            tickFormatter={(value) => compactNumber(Number(value))}
          />
          <Tooltip
            cursor={ct.lineCursor}
            formatter={tooltipFormatter}
            contentStyle={ct.tooltipStyle}
            itemStyle={ct.tooltipItemStyle}
            labelStyle={ct.tooltipLabelStyle}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: ct.legendColor }} iconType="circle" iconSize={7} />
          {series.map((item, index) => (
            <Line
              key={item.name}
              type="monotone"
              dataKey={item.name}
              stroke={CHART_COLORS[index % CHART_COLORS.length]}
              strokeWidth={2.2}
              dot={{ r: 2.5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} barGap={4}>
        <CartesianGrid stroke={ct.gridStroke} vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: ct.tickFill, fontSize: 10.5 }} />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fill: ct.tickFill, fontSize: 10 }}
          tickFormatter={(value) => compactNumber(Number(value))}
        />
        <Tooltip
          formatter={tooltipFormatter}
          cursor={ct.barCursor}
          contentStyle={ct.tooltipStyle}
          itemStyle={ct.tooltipItemStyle}
          labelStyle={ct.tooltipLabelStyle}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: ct.legendColor }} iconType="circle" iconSize={7} />
        {series.map((item, index) => (
          <Bar
            key={item.name}
            dataKey={item.name}
            fill={CHART_COLORS[index % CHART_COLORS.length]}
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

export function MiniBarChart({
  labels,
  values,
  height = 220,
  color = '#4F2AE8',
  moneyFormat = false,
}: {
  labels: string[]
  values: number[]
  height?: number
  color?: string
  moneyFormat?: boolean
}) {
  const { lightsOn } = useLightTheme()
  const ct = getChartTheme(lightsOn)
  const data = labels.map((label, index) => ({ label, value: values[index] ?? 0 }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={ct.gridStroke} vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: ct.tickFill, fontSize: 10 }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: ct.tickFill, fontSize: 10 }} />
        <Tooltip
          cursor={ct.barCursor}
          formatter={(value: unknown) => (moneyFormat ? money(Number(value)) : String(value))}
          contentStyle={ct.tooltipStyle}
          itemStyle={ct.tooltipItemStyle}
          labelStyle={ct.tooltipLabelStyle}
        />
        <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={34} />
      </BarChart>
    </ResponsiveContainer>
  )
}


