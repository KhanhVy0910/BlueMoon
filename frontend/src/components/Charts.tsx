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

const CHART_COLORS = ['#F46B35', '#1491A3', '#3986E8', '#18A66A', '#F3A62D', '#E45151', '#8B5CF6', '#14B8A6']

function getChartTheme(lightsOn: boolean) {
  return {
    gridStroke: lightsOn ? '#EDEFF3' : 'rgba(148, 210, 224, 0.12)',
    tickFill: lightsOn ? '#8A919E' : '#93B3C4',
    legendColor: lightsOn ? '#7C8492' : '#93B3C4',
    barCursor: { fill: lightsOn ? 'rgba(15, 89, 100, 0.06)' : 'rgba(148, 210, 224, 0.08)' },
    lineCursor: { stroke: lightsOn ? '#CBD5E1' : 'rgba(148, 210, 224, 0.28)', strokeWidth: 1 },
    tooltipStyle: lightsOn
      ? {
          borderRadius: 8,
          backgroundColor: '#FFFFFF',
          borderColor: '#E6E8EC',
          color: '#182230',
          fontSize: 11,
        }
      : {
          borderRadius: 8,
          backgroundColor: '#0D2432',
          borderColor: 'rgba(148, 210, 224, 0.26)',
          color: '#E6F2F8',
          fontSize: 11,
          boxShadow: '0 10px 28px rgba(2, 10, 16, 0.45)',
        },
    tooltipItemStyle: lightsOn ? undefined : { color: '#E6F2F8' },
    tooltipLabelStyle: lightsOn ? undefined : { color: '#93B3C4', fontWeight: 600 },
  }
}

export function Sparkline({ data, color = '#F46B35' }: { data: number[]; color?: string }) {
  const points = data.map((value) => ({ value }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`spark-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.28} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={1.7}
          fill={`url(#spark-${color.replace('#', '')})`}
          isAnimationActive={false}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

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
        <Bar dataKey="revenue" name="Doanh thu" fill="#F46B35" radius={[4, 4, 0, 0]} maxBarSize={30} />
        <Bar dataKey="cost" name="Chi phí" fill="#1491A3" radius={[4, 4, 0, 0]} maxBarSize={30} />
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
  color = '#F46B35',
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

export { CHART_COLORS }
