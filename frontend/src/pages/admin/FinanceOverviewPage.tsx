import { useNavigate } from 'react-router-dom'
import { Alert, Button, Select, Spin, Tag } from 'antd'
import { DownloadOutlined, FileAddOutlined, FileTextOutlined, FundOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { KpiCard } from '../../components/KpiCard'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { DonutChart, ReportChart } from '../../components/Charts'
import { useFetch } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import { compactMoney, date, exportCsv, money, number, statusColors, statusLabels } from '../../lib/format'
import type { FinanceOverview, Invoice } from '../../types'

const statusColorMap: Record<string, string> = {
  PAID: '#18A66A',
  PARTIALLY_PAID: '#F3A62D',
  ISSUED: '#3986E8',
  OVERDUE: '#E45151',
  CANCELLED: '#98A1AE',
}

export function FinanceOverviewPage() {
  const navigate = useNavigate()
  const { buildingId, setBuildingId, buildings, periodId, setPeriodId, periods } = useUi()
  const query = new URLSearchParams()
  if (periodId) query.set('periodId', String(periodId))
  if (buildingId) query.set('buildingId', String(buildingId))
  const { data, loading, error } = useFetch<FinanceOverview>(`/finance/overview?${query.toString()}`, [
    periodId,
    buildingId,
  ])

  const donutData = (data?.statusBreakdown ?? []).map((item) => ({
    name: statusLabels[item.status] ?? item.status,
    value: Number(item.amount),
    color: statusColorMap[item.status] ?? '#98A1AE',
  }))

  const exportData = () => {
    if (!data) return
    exportCsv(
      'bao-cao-tai-chinh.csv',
      data.upcoming.map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã hóa đơn' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'periodName', label: 'Kỳ thanh toán' },
        { key: 'dueDate', label: 'Hạn thanh toán' },
        { key: 'totalAmount', label: 'Tổng tiền' },
        { key: 'paidAmount', label: 'Đã thanh toán' },
        { key: 'debt', label: 'Còn nợ' },
        { key: 'status', label: 'Trạng thái', format: (value) => statusLabels[String(value)] ?? String(value ?? '') },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Tổng quan tài chính"
        subtitle="Theo dõi hóa đơn, dòng tiền và công nợ của toàn khu chung cư."
        actions={
          <>
            <Select
              value={periodId ?? undefined}
              onChange={(value) => setPeriodId(Number(value))}
              style={{ width: 150 }}
              placeholder="Kỳ thanh toán"
              options={periods.map((item) => ({ label: item.name, value: item.id }))}
            />
            <Select
              value={buildingId ?? 'ALL'}
              onChange={(value) => setBuildingId(value === 'ALL' ? null : Number(value))}
              style={{ width: 150 }}
              options={[
                { label: 'Tất cả tòa nhà', value: 'ALL' },
                ...buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
              ]}
            />
            <Button icon={<DownloadOutlined />} onClick={exportData} disabled={!data}>
              Xuất báo cáo
            </Button>
            <Button type="primary" icon={<FileAddOutlined />} onClick={() => navigate('/admin/invoices?create=1')}>
              Tạo hóa đơn
            </Button>
          </>
        }
      />

      {error ? <Alert type="error" showIcon title={error} style={{ marginBottom: 14 }} /> : null}

      <Spin spinning={loading}>
        <div className="bm-grid bm-grid-4">
          <KpiCard
            label="Tổng hóa đơn kỳ này"
            value={data ? compactMoney(data.totalInvoiced) : '—'}
            sub={data ? `${number(data.invoiceCount)} hóa đơn được phát hành` : ''}
            icon={<FileTextOutlined />}
            tone="teal"
            onClick={() => navigate('/admin/invoices')}
          />
          <KpiCard
            label="Tổng tiền đã thu"
            value={data ? compactMoney(data.totalPaid) : '—'}
            sub="Thanh toán hợp lệ đã xác nhận"
            icon={<WalletOutlined />}
            tone="green"
            onClick={() => navigate('/admin/payments')}
          />
          <KpiCard
            label="Tổng công nợ"
            value={data ? compactMoney(data.totalDebt) : '—'}
            sub="Số tiền còn phải thu"
            icon={<FundOutlined />}
            tone="amber"
            onClick={() => navigate('/admin/finance/debts')}
          />
          <KpiCard
            label="Hóa đơn quá hạn"
            value={data ? number(data.overdueCount) : '—'}
            sub="Cần ưu tiên nhắc thanh toán"
            icon={<FileTextOutlined />}
            tone={data && data.overdueCount > 0 ? 'red' : 'green'}
            onClick={() => navigate('/admin/invoices?status=OVERDUE')}
          />
        </div>

        <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
          <Panel title="Thu tiền theo tháng" subtitle="So sánh số tiền cần thu và số tiền đã thu theo kỳ">
            {data ? (
              <ReportChart
                labels={data.monthly.map((item) => item.label)}
                series={[
                  { name: 'Cần thu', data: data.monthly.map((item) => Number(item.required)) },
                  { name: 'Đã thu', data: data.monthly.map((item) => Number(item.collected)) },
                ]}
              />
            ) : (
              <div style={{ height: 280 }} />
            )}
          </Panel>
          <Panel title="Cơ cấu công nợ" subtitle="Phân bổ hóa đơn theo trạng thái">
            <DonutChart data={donutData} centerLabel="Tổng giá trị hóa đơn" />
            <div className="bm-stack" style={{ marginTop: 8 }}>
              {(data?.statusBreakdown ?? []).map((item) => (
                <div key={item.status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
                    <Tag color={statusColors[item.status]} style={{ marginInlineEnd: 0 }}>
                      {statusLabels[item.status] ?? item.status}
                    </Tag>
                    <span className="bm-muted">{item.count} hóa đơn</span>
                  </span>
                  <span className="bm-money" style={{ fontSize: 11.5 }}>
                    {compactMoney(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div style={{ marginTop: 14 }}>
          <Panel
            title="Hóa đơn gần đến hạn hoặc quá hạn"
            subtitle="Danh sách cần ưu tiên theo dõi và nhắc thanh toán"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/admin/invoices')}>
                Xem tất cả
              </Button>
            }
            noPadding
          >
            <DataTable<Invoice>
              columns={[
                { title: 'Mã hóa đơn', dataIndex: 'code', width: 180, render: (value) => <span className="bm-link">{value}</span> },
                { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 100 },
                { title: 'Kỳ', dataIndex: 'periodName', width: 120 },
                { title: 'Hạn thanh toán', dataIndex: 'dueDate', width: 130, render: (value) => date(value) },
                { title: 'Tổng tiền', dataIndex: 'totalAmount', width: 130, align: 'right', render: (value) => money(value) },
                { title: 'Đã trả', dataIndex: 'paidAmount', width: 130, align: 'right', render: (value) => money(value) },
                {
                  title: 'Còn nợ',
                  dataIndex: 'debt',
                  width: 140,
                  align: 'right',
                  render: (value: number) => <span style={{ color: value > 0 ? '#E45151' : undefined }}>{money(value)}</span>,
                },
                {
                  title: 'Quá hạn',
                  dataIndex: 'overdueDays',
                  width: 90,
                  align: 'center',
                  render: (value: number) => (value > 0 ? <Tag color="red">{value} ngày</Tag> : <span className="bm-muted">—</span>),
                },
                { title: 'Trạng thái', dataIndex: 'status', width: 140, render: (value) => <StatusTag status={value} /> },
              ]}
              data={data?.upcoming ?? []}
              loading={loading}
              onRow={(record) => ({ onClick: () => navigate(`/admin/invoices/${record.id}`) })}
              emptyText="Không có hóa đơn cần thu"
            />
          </Panel>
        </div>
      </Spin>
    </>
  )
}
