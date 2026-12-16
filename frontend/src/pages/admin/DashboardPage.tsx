import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { BankOutlined, FileTextOutlined, HomeOutlined, TeamOutlined, ToolOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { DonutChart, ProgressBar, ReportChart } from '../../components/Charts'
import { useAuth } from '../../context/AuthContext'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, money, statusLabels } from '../../lib/format'
import type { DashboardSummary, Invoice } from '../../types'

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
}

const invoiceStatusColors: Record<string, string> = {
  DRAFT: '#929DB0',
  ISSUED: '#4385E8',
  PARTIALLY_PAID: '#F3B94F',
  PAID: '#35B98B',
  CANCELLED: '#526078',
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const { data, loading } = useFetch<DashboardSummary>('/dashboard')
  const { data: report } = useFetch<ReportResponse>('/reports')

  const trendPeriods = useMemo(() => [...(report?.periods ?? [])].slice(0, 6).reverse(), [report])
  const labels = trendPeriods.map((item) => item.code || item.name)
  const paidSeries = trendPeriods.map((item) => item.paidAmount)
  const debtSeries = trendPeriods.map((item) => item.debt)

  const statusData = useMemo(
    () =>
      Object.entries(report?.statusCounts ?? {})
        .filter(([, value]) => value > 0)
        .map(([status, value]) => ({
          name: statusLabels[status] ?? status,
          value,
          color: invoiceStatusColors[status],
        })),
    [report],
  )

  const occupancyRate = data?.apartments ? (data.occupied / data.apartments) * 100 : 0
  const collectionRate = data?.invoiceTotal ? (data.invoicePaid / data.invoiceTotal) * 100 : 0
  const overdueRate = data?.unpaidInvoices ? (data.overdueInvoices / data.unpaidInvoices) * 100 : 0

  const columns = [
    { title: 'Hóa đơn', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
    { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
    { title: 'Kỳ', dataIndex: 'periodName', key: 'periodName' },
    { title: 'Tổng', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => money(v) },
    { title: 'Còn nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
    { title: 'Hạn', dataIndex: 'dueDate', key: 'dueDate', render: (v: string) => date(v) },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
  ]

  return (
    <div>
      <PageHeader title="Tổng quan" subtitle="Tình hình vận hành chung cư Blue Moon" />

      <div className="bm-finance-kpis">
        <KpiCard label="Căn hộ" value={data?.apartments ?? 0} sub={`${data?.occupied ?? 0} đang sử dụng · ${data?.vacant ?? 0} trống`} icon={<HomeOutlined />} tone="blue" loading={loading} onClick={isAdmin ? () => navigate('/admin/buildings') : undefined} />
        <KpiCard label="Cư dân" value={data?.residents ?? 0} sub="Hồ sơ cư dân đang quản lý" icon={<TeamOutlined />} tone="teal" loading={loading} onClick={isAdmin ? () => navigate('/admin/residents') : undefined} />
        <KpiCard label="Công nợ" value={compactMoney(data?.debt)} sub={`${data?.unpaidInvoices ?? 0} hóa đơn chưa thu đủ`} icon={<WalletOutlined />} tone="orange" loading={loading} spark={debtSeries.length > 1 ? debtSeries : undefined} onClick={() => navigate('/admin/finance/debts')} />
        <KpiCard label="Chờ xử lý" value={(data?.pendingPayments ?? 0) + (data?.pendingMaintenance ?? 0)} sub={`${data?.pendingPayments ?? 0} thanh toán · ${data?.pendingMaintenance ?? 0} bảo trì`} icon={<ToolOutlined />} tone="amber" loading={loading} onClick={() => navigate(isAdmin ? '/admin/maintenance' : '/admin/finance/payments')} />
      </div>

      <div className="bm-finance-kpis">
        <KpiCard label="Hóa đơn quá hạn" value={data?.overdueInvoices ?? 0} sub="Cần nhắc thu" icon={<FileTextOutlined />} tone="red" loading={loading} />
        <KpiCard label="Chỉ số chờ duyệt" value={data?.pendingReadings ?? 0} sub="Điện nước" icon={<BankOutlined />} tone="green" loading={loading} onClick={() => navigate('/admin/meter-readings')} />
        <KpiCard label="Đã thu" value={compactMoney(data?.invoicePaid)} sub={`Tổng phát hành ${compactMoney(data?.invoiceTotal)}`} icon={<WalletOutlined />} tone="teal" loading={loading} spark={paidSeries.length > 1 ? paidSeries : undefined} />
      </div>

      <div className="bm-finance-split">
        <Panel title="Xu hướng thu & công nợ" subtitle="Sáu kỳ gần nhất" className="bm-chart-card">
          <ReportChart
            labels={labels}
            series={[
              { name: 'Đã thu', data: paidSeries },
              { name: 'Công nợ', data: debtSeries },
            ]}
            type="line"
            height={270}
          />
        </Panel>
        <Panel title="Cơ cấu trạng thái hóa đơn" subtitle="Toàn hệ thống" className="bm-chart-card">
          {statusData.length ? (
            <DonutChart data={statusData} centerLabel="Hóa đơn" moneyFormat={false} height={270} />
          ) : (
            <div className="bm-finance-empty">Chưa có dữ liệu hóa đơn.</div>
          )}
        </Panel>
      </div>

      <div className="bm-finance-split">
        <Panel title="Tiến độ vận hành" subtitle="Tỷ lệ lấp đầy và thu hóa đơn">
          <div className="bm-progress-list">
            <ProgressBar label="Tỷ lệ lấp đầy căn hộ" percent={occupancyRate} />
            <ProgressBar label="Tỷ lệ thu hóa đơn" percent={collectionRate} color="#35B98B" />
            <ProgressBar label="Tỷ lệ hóa đơn quá hạn" percent={overdueRate} color="#EE7182" />
          </div>
        </Panel>
        <Panel title="Hóa đơn gần đây" noPadding>
          <DataTable<Invoice> columns={columns} data={data?.recentInvoices ?? []} loading={loading} pagination={false} />
        </Panel>
      </div>
    </div>
  )
}
