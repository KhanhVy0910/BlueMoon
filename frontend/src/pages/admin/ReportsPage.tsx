import { useMemo, useState } from 'react'
import { Button, Segmented, Space } from 'antd'
import { DownloadOutlined, FileTextOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { KpiCard } from '../../components/KpiCard'
import { DonutChart, ProgressBar, ReportChart } from '../../components/Charts'
import { useFetch } from '../../lib/hooks'
import { compactMoney, exportCsv, money, number, statusLabels } from '../../lib/format'
import type { Apartment } from '../../types'

interface PeriodReport {
  periodId: number
  code: string
  name: string
  status: string
  invoiceCount: number
  totalAmount: number
  paidAmount: number
  debt: number
}

interface ReportResponse {
  periods: PeriodReport[]
  statusCounts: Record<string, number>
  debts: Apartment[]
  apartmentCount: number
}

const statusColors: Record<string, string> = {
  DRAFT: '#A0A3B1',
  ISSUED: '#5299E8',
  PARTIALLY_PAID: '#F3B847',
  PAID: '#24B47E',
  CANCELLED: '#777B8B',
  OVERDUE: '#EB6B79',
}

export function ReportsPage() {
  const { data, loading } = useFetch<ReportResponse>('/reports')
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar')
  const [limit, setLimit] = useState('6')

  const periods = data?.periods ?? []

  const chartPeriods = useMemo(
    () => [...periods].slice(0, Number(limit)).reverse(),
    [limit, periods],
  )

  const chart = useMemo(
    () => ({
      labels: chartPeriods.map((item) => item.code || item.name),
      series: [
        { name: 'Đã thu', data: chartPeriods.map((item) => item.paidAmount) },
        { name: 'Công nợ', data: chartPeriods.map((item) => item.debt) },
      ],
    }),
    [chartPeriods],
  )

  const totals = useMemo(
    () =>
      periods.reduce(
        (acc, item) => ({
          total: acc.total + item.totalAmount,
          paid: acc.paid + item.paidAmount,
          debt: acc.debt + item.debt,
          invoices: acc.invoices + item.invoiceCount,
        }),
        { total: 0, paid: 0, debt: 0, invoices: 0 },
      ),
    [periods],
  )

  const statusData = useMemo(
    () =>
      Object.entries(data?.statusCounts ?? {})
        .filter(([, value]) => value > 0)
        .map(([status, value]) => ({
          name: statusLabels[status] ?? status,
          value,
          color: statusColors[status],
        })),
    [data],
  )

  const exportReport = () => {
    exportCsv(
      `bao-cao-tai-chinh-${new Date().toISOString().slice(0, 10)}.csv`,
      periods as unknown as Record<string, unknown>[],
      [
        { key: 'code', label: 'Mã kỳ' },
        { key: 'name', label: 'Tên kỳ' },
        { key: 'invoiceCount', label: 'Số hóa đơn' },
        { key: 'totalAmount', label: 'Tổng phát hành', format: (value) => money(Number(value)) },
        { key: 'paidAmount', label: 'Đã thu', format: (value) => money(Number(value)) },
        { key: 'debt', label: 'Công nợ', format: (value) => money(Number(value)) },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  return (
    <div>
      <PageHeader
        title="Báo cáo"
        subtitle="Tổng hợp tài chính theo kỳ thanh toán và trạng thái hóa đơn"
        actions={
          <Button icon={<DownloadOutlined />} onClick={exportReport} disabled={!periods.length}>
            Xuất CSV
          </Button>
        }
      />

      <div className="bm-finance-kpis">
        <KpiCard
          label="Tổng phát hành"
          value={compactMoney(totals.total)}
          sub={`${number(totals.invoices)} hóa đơn`}
          icon={<FileTextOutlined />}
          tone="blue"
          loading={loading}
        />
        <KpiCard
          label="Đã thu"
          value={compactMoney(totals.paid)}
          sub={totals.total ? `${Math.round((totals.paid / totals.total) * 100)}% tổng phát hành` : 'Chưa có dữ liệu'}
          icon={<WalletOutlined />}
          tone="green"
          loading={loading}
        />
        <KpiCard
          label="Công nợ"
          value={compactMoney(totals.debt)}
          sub={`${periods.length} kỳ thanh toán`}
          icon={<FileTextOutlined />}
          tone="orange"
          loading={loading}
        />
      </div>

      <div className="bm-finance-split">
        <Panel
          title="Thu - công nợ theo kỳ"
          subtitle={`Hiển thị ${chartPeriods.length} kỳ gần nhất`}
          extra={
            <Space size={6}>
              <Segmented
                size="small"
                value={limit}
                onChange={(value) => setLimit(String(value))}
                options={[
                  { label: '6 kỳ', value: '6' },
                  { label: '12 kỳ', value: '12' },
                ]}
              />
              <Segmented
                size="small"
                value={chartType}
                onChange={(value) => setChartType(value as 'bar' | 'line')}
                options={[
                  { label: 'Cột', value: 'bar' },
                  { label: 'Đường', value: 'line' },
                ]}
              />
            </Space>
          }
        >
          <ReportChart
            labels={chart.labels}
            series={chart.series}
            height={280}
            type={chartType}
          />
        </Panel>
        <Panel title="Trạng thái hóa đơn" subtitle="Toàn bộ hệ thống">
          {statusData.length ? (
            <DonutChart data={statusData} centerLabel="Hóa đơn" moneyFormat={false} height={280} />
          ) : (
            <div className="bm-finance-empty">Chưa có dữ liệu hóa đơn.</div>
          )}
        </Panel>
      </div>

      <Panel title="Tiến độ thu toàn hệ thống" subtitle="Tỷ lệ đã thu trên tổng phát hành">
        <div className="bm-progress-list">
          <ProgressBar
            label="Tỷ lệ thu"
            percent={totals.total ? (totals.paid / totals.total) * 100 : 0}
            color="#24B47E"
          />
          <ProgressBar
            label="Tỷ lệ công nợ"
            percent={totals.total ? (totals.debt / totals.total) * 100 : 0}
            color="#EB6B79"
          />
        </div>
      </Panel>

      <Panel title="Tổng hợp theo kỳ" noPadding>
        <DataTable<PeriodReport>
          columns={[
            { title: 'Mã kỳ', dataIndex: 'code', key: 'code' },
            { title: 'Tên kỳ', dataIndex: 'name', key: 'name' },
            { title: 'Số hóa đơn', dataIndex: 'invoiceCount', key: 'invoiceCount', render: (v: number) => number(v) },
            { title: 'Tổng phát hành', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => money(v) },
            { title: 'Đã thu', dataIndex: 'paidAmount', key: 'paidAmount', render: (v: number) => money(v) },
            { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={periods}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
