import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Segmented, Select, Space } from 'antd'
import {
  AlertOutlined,
  ArrowRightOutlined,
  FileAddOutlined,
  FileTextOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  WalletOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { DonutChart, ProgressBar, ReportChart } from '../../components/Charts'
import { FinanceHelp } from '../../components/FinanceHelp'
import { LocationFilter, emptyLocation, locationQuery, type LocationValue } from '../../components/LocationFilter'
import { useFetch } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import { compactMoney, money, statusLabels } from '../../lib/format'
import type { Apartment, FinanceOverview, Invoice } from '../../types'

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

export function FinanceOverviewPage() {
  const navigate = useNavigate()
  const { periods } = useUi()
  const [periodId, setPeriodId] = useState<number | null>(null)
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar')
  useEffect(() => {
    if (periodId == null && periods.length) setPeriodId(periods[0].id)
  }, [periodId, periods])
  const locationParams = locationQuery(location)
  const scopedParams = new URLSearchParams(locationParams)
  if (periodId) scopedParams.set('billingPeriodId', String(periodId))
  const scopedQuery = scopedParams.toString() ? `?${scopedParams.toString()}` : ''
  const locationStr = locationParams.toString()
  const debtScope = locationStr ? `?${locationStr}` : ''
  const periodScope = periodId ? `?billingPeriodId=${periodId}` : ''
  const { data: overview, loading, reload } = useFetch<FinanceOverview>(`/finance/overview${scopedQuery}`, [
    periodId,
    location.buildingId,
    location.floorId,
    location.apartmentId,
  ])
  const { data: report } = useFetch<ReportResponse>(`/reports${periodScope}`, [periodId])
  const { data: invoices } = useFetch<Invoice[]>(`/invoices${scopedQuery}`, [
    periodId,
    location.buildingId,
    location.floorId,
    location.apartmentId,
  ])
  const { data: debts } = useFetch<Apartment[]>(`/finance/debts${debtScope}`, [
    location.buildingId,
    location.floorId,
    location.apartmentId,
  ])

  const selectedPeriod = periods.find((item) => item.id === periodId)

  const periodChart = useMemo(() => {
    const list = [...(report?.periods ?? [])].slice(0, 6).reverse()
    return {
      labels: list.map((item) => item.code || item.name),
      series: [
        { name: 'Đã thu', data: list.map((item) => item.paidAmount) },
        { name: 'Công nợ', data: list.map((item) => item.debt) },
      ],
    }
  }, [report])

  const statusData = useMemo(
    () =>
      Object.entries(report?.statusCounts ?? {})
        .filter(([, value]) => value > 0)
        .map(([status, value]) => ({
          name: statusLabels[status] ?? status,
          value,
          color: statusColors[status],
        })),
    [report],
  )

  const aging = useMemo(() => {
    const rows = (invoices ?? []).filter(
      (invoice) => !['CANCELLED', 'DRAFT'].includes(invoice.status) && invoice.debt > 0,
    )
    const buckets = [
      { label: 'Trong hạn', value: 0, count: 0 },
      { label: '1 - 30 ngày', value: 0, count: 0 },
      { label: '31 - 60 ngày', value: 0, count: 0 },
      { label: 'Trên 60 ngày', value: 0, count: 0 },
    ]
    rows.forEach((invoice) => {
      const days = invoice.overdueDays ?? 0
      const index = days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : 3
      buckets[index].value += invoice.debt
      buckets[index].count += 1
    })
    return buckets
  }, [invoices])

  const topDebts = useMemo(
    () => [...(debts ?? [])].sort((a, b) => (b.debt ?? 0) - (a.debt ?? 0)).slice(0, 8),
    [debts],
  )

  const collectionRate = overview?.totalAmount
    ? Math.round((overview.paidAmount / overview.totalAmount) * 100)
    : 0
  const overdueRate = overview?.unpaidInvoices
    ? (overview.overdueInvoices / overview.unpaidInvoices) * 100
    : 0

  return (
    <div>
      <PageHeader
        title="Tổng quan tài chính"
          subtitle={`${selectedPeriod ? selectedPeriod.name : 'Tất cả kỳ'} · Hóa đơn phải thu · Phiếu thu đã xác nhận · Công nợ = đã phát hành − đã thu`}
        actions={
          <Space wrap>
            <Select
              style={{ width: 170 }}
              placeholder="Chọn kỳ"
              value={periodId ?? undefined}
              onChange={(value) => setPeriodId(Number(value))}
              options={periods.map((period) => ({ label: period.name, value: period.id }))}
            />
            <Button icon={<ReloadOutlined />} onClick={reload}>
              Làm mới
            </Button>
            <Button icon={<FileAddOutlined />} onClick={() => navigate('/admin/finance/invoices')}>
              Tạo hóa đơn
            </Button>
            <Button type="primary" icon={<WalletOutlined />} onClick={() => navigate('/admin/finance/payments')}>
              Ghi nhận thanh toán
            </Button>
          </Space>
        }
      />

      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
      </div>
      <FinanceHelp />

      <div className="bm-finance-kpis">
        <KpiCard
          label="Tổng phát hành"
          value={compactMoney(overview?.totalAmount)}
          sub={`${overview?.invoiceCount ?? 0} hóa đơn đã phát hành`}
          icon={<FileTextOutlined />}
          tone="blue"
          loading={loading}
          onClick={() => navigate('/admin/finance/invoices')}
        />
        <KpiCard
          label="Đã thu"
          value={compactMoney(overview?.paidAmount)}
          sub={`${collectionRate}% trên tổng phát hành`}
          icon={<WalletOutlined />}
          tone="green"
          loading={loading}
          trend={`${collectionRate}%`}
          spark={periodChart.series[0]?.data.length > 1 ? periodChart.series[0].data : undefined}
          onClick={() => navigate('/admin/finance/payments')}
        />
        <KpiCard
          label="Công nợ còn lại"
          value={compactMoney(overview?.debt)}
          sub={`${overview?.unpaidInvoices ?? 0} hóa đơn chưa thu đủ`}
          icon={<AlertOutlined />}
          tone="orange"
          loading={loading}
          spark={periodChart.series[1]?.data.length > 1 ? periodChart.series[1].data : undefined}
          onClick={() => navigate('/admin/finance/debts')}
        />
        <KpiCard
          label="Quá hạn"
          value={overview?.overdueInvoices ?? 0}
          sub={`${overview?.pendingPayments ?? 0} thanh toán chờ xác nhận`}
          icon={<AlertOutlined />}
          tone="red"
          loading={loading}
          onClick={() => navigate('/admin/finance/debts')}
        />
      </div>

      <div className="bm-finance-split">
        <Panel
          title="Thu - công nợ theo kỳ"
          subtitle="Sáu kỳ gần nhất"
          className="bm-chart-card"
          extra={
            <Segmented
              size="small"
              value={chartType}
              onChange={(value) => setChartType(value as 'bar' | 'line')}
              options={[
                { label: 'Cột', value: 'bar' },
                { label: 'Đường', value: 'line' },
              ]}
            />
          }
        >
          <ReportChart labels={periodChart.labels} series={periodChart.series} height={260} type={chartType} />
        </Panel>
        <Panel title="Trạng thái hóa đơn" subtitle={selectedPeriod?.name ?? 'Tất cả kỳ'}>
          {statusData.length ? (
            <DonutChart data={statusData} centerLabel="Hóa đơn" moneyFormat={false} height={260} />
          ) : (
            <div className="bm-finance-empty">Chưa có hóa đơn trong phạm vi đang chọn.</div>
          )}
        </Panel>
      </div>

      <Panel title="Tiến độ thu" subtitle="Tỷ lệ đã thu trên tổng phát hành và mức độ quá hạn">
        <div className="bm-progress-list">
          <ProgressBar label="Tỷ lệ thu trên tổng phát hành" percent={collectionRate} color="#24B47E" />
          <ProgressBar label="Tỷ lệ hóa đơn quá hạn" percent={overdueRate} color="#EB6B79" />
        </div>
      </Panel>

      <div className="bm-finance-split">
        <Panel
          title="Tuổi công nợ"
          subtitle="Phân loại theo số ngày quá hạn của hóa đơn"
          extra={
            <Button type="link" size="small" onClick={() => navigate('/admin/finance/debts')}>
              Xem công nợ <ArrowRightOutlined />
            </Button>
          }
        >
          <div className="bm-aging-grid">
            {aging.map((bucket, index) => (
              <div
                key={bucket.label}
                className={`bm-aging-card${index === 3 && bucket.value > 0 ? ' is-danger' : ''}`}
              >
                <span className="bm-aging-label">{bucket.label}</span>
                <strong>{compactMoney(bucket.value)}</strong>
                <span className="bm-aging-count">{bucket.count} hóa đơn</span>
              </div>
            ))}
          </div>
          <div className="bm-finance-note">
            Ưu tiên xử lý các hóa đơn trên 60 ngày và xác nhận thanh toán đang chờ để giữ số liệu chính xác.
          </div>
        </Panel>

        <Panel title="Căn hộ cần thu" subtitle="Công nợ cao nhất trong phạm vi đang chọn" noPadding>
          <DataTable<Apartment>
            columns={[
              { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
              { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
              { title: 'Chủ hộ', dataIndex: 'headName', key: 'headName' },
              { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (value: number) => money(value) },
              {
                title: '',
                key: 'action',
                width: 96,
                render: (_: unknown, record: Apartment) => (
                  <Button
                    size="small"
                    type="link"
                    onClick={() => navigate(`/admin/finance/payments?apartmentId=${record.id}`)}
                  >
                    Thu tiền
                  </Button>
                ),
              },
            ]}
            data={topDebts}
            pagination={false}
          />
        </Panel>
      </div>

      <Panel title="Lối tắt nghiệp vụ" subtitle="Các thao tác thường dùng trong tháng">
        <div className="bm-finance-shortcuts">
          <button type="button" onClick={() => navigate('/admin/finance/invoices')}>
            <FileAddOutlined />
            <span>Tạo hóa đơn</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/finance/payments')}>
            <WalletOutlined />
            <span>Ghi nhận thanh toán</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/meter-readings')}>
            <FileTextOutlined />
            <span>Duyệt chỉ số</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/finance/debts')}>
            <AlertOutlined />
            <span>Theo dõi công nợ</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/finance/reconciliation')}>
            <SafetyCertificateOutlined />
            <span>Đối soát tài chính</span>
          </button>
        </div>
      </Panel>
    </div>
  )
}
