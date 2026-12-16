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

const LIGHT_CHART_COLORS = ['#3155D9', '#4385E8', '#25C5D9', '#70C9ED', '#A9DDF2', '#172554', '#35B98B', '#F3B94F', '#EE7182']
const DARK_CHART_COLORS = ['#5B8CFF', '#70C9ED', '#25C5D9', '#4385E8', '#A9DDF2', '#8FB4FF', '#35C99A', '#F5C15E', '#F47A8A']
const DARK_BAR_COLORS = ['#4385E8', '#25C5D9', '#70C9ED', '#5B8CFF', '#A9DDF2', '#35C99A', '#F5C15E', '#F47A8A']

export const CHART_COLORS = LIGHT_CHART_COLORS

const SEMANTIC = {
  primary: '#3155D9',
  secondary: '#4385E8',
  success: '#35B98B',
  warning: '#F3B94F',
  danger: '#EE7182',
  info: '#4385E8',
  pending: '#F3B94F',
  muted: '#929DB0',
}

function chartColors(lightsOn: boolean) {
  return lightsOn ? LIGHT_CHART_COLORS : DARK_CHART_COLORS
}

function getChartTheme(lightsOn: boolean) {
  return {
    gridStroke: lightsOn ? '#E6EBF3' : '#243A5E',
    tickFill: lightsOn ? '#526078' : '#A7BBD9',
    legendColor: lightsOn ? '#526078' : '#A7BBD9',
    barCursor: { fill: lightsOn ? 'rgba(49, 85, 217, 0.05)' : 'rgba(91, 140, 255, 0.08)' },
    lineCursor: { stroke: lightsOn ? '#E6EBF3' : '#243A5E', strokeWidth: 1 },
    tooltipStyle: lightsOn
      ? {
          borderRadius: 8,
          backgroundColor: '#FFFFFF',
          borderColor: '#E6EBF3',
          color: '#172033',
          fontSize: 12,
          boxShadow: '0 8px 24px rgba(23, 32, 51, 0.08)',
        }
      : {
          borderRadius: 8,
          backgroundColor: '#172A47',
          borderColor: '#243A5E',
          color: '#EAF2FF',
          fontSize: 12,
          boxShadow: '0 10px 24px rgba(3, 10, 24, 0.4)',
        },
    tooltipItemStyle: lightsOn ? undefined : { color: '#EAF2FF' },
    tooltipLabelStyle: lightsOn ? undefined : { color: '#A7BBD9', fontWeight: 600 },
  }
}

export function Sparkline({ data, color }: { data: number[]; color?: string }) {
  const { lightsOn } = useLightTheme()
  const resolvedColor = color ?? (lightsOn ? '#3155D9' : '#5B8CFF')
  const points = data.map((value) => ({ value }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <Area
          type="monotone"
          dataKey="value"
          stroke={resolvedColor}
          strokeWidth={1.8}
          fill={resolvedColor}
          fillOpacity={lightsOn ? 0.1 : 0.16}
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
  color,
  suffix,
}: {
  label: string
  value?: number | string
  max?: number
  percent?: number
  color?: string
  suffix?: string
}) {
  const { lightsOn } = useLightTheme()
  const resolvedColor = color ?? (lightsOn ? SEMANTIC.primary : '#5B8CFF')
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
        <div className="bm-progress-fill" style={{ width: `${clamped}%`, background: resolvedColor }} />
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
        <Bar
          dataKey="revenue"
          name="Doanh thu"
          fill={lightsOn ? '#3155D9' : '#5B8CFF'}
          radius={[4, 4, 0, 0]}
          maxBarSize={30}
        />
        <Bar
          dataKey="cost"
          name="Chi phí"
          fill={lightsOn ? '#25C5D9' : '#25C5D9'}
          radius={[4, 4, 0, 0]}
          maxBarSize={30}
        />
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
              <Cell key={entry.name} fill={entry.color ?? chartColors(lightsOn)[index % chartColors(lightsOn).length]} />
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
              stroke={chartColors(lightsOn)[index % chartColors(lightsOn).length]}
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
            fill={(lightsOn ? LIGHT_CHART_COLORS : DARK_BAR_COLORS)[index % (lightsOn ? LIGHT_CHART_COLORS : DARK_BAR_COLORS).length]}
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
  color,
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
  const resolvedColor = color ?? (lightsOn ? '#3155D9' : '#5B8CFF')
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
        <Bar dataKey="value" fill={resolvedColor} radius={[4, 4, 0, 0]} maxBarSize={34} />
      </BarChart>
    </ResponsiveContainer>
  )
}


