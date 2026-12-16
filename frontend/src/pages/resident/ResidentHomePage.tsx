import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tag } from 'antd'
import { BellOutlined, FileTextOutlined, HomeOutlined, ToolOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { DonutChart, ProgressBar, ReportChart } from '../../components/Charts'
import { useFetch } from '../../lib/hooks'
import { money, residentApartmentLiving, residentApartmentRole } from '../../lib/format'
import type { Apartment, Invoice, ResidentHome } from '../../types'

export function ResidentHomePage() {
  const navigate = useNavigate()
  const { data, loading } = useFetch<ResidentHome>('/resident/home')
  const { data: invoices } = useFetch<Invoice[]>('/resident/invoices')
  const apartments = data?.apartments ?? []
  const livingCount = apartments.filter((item) => item.isLiving).length

  const invoiceCharts = useMemo(() => {
    const list = invoices ?? []
    const total = list.reduce((sum, item) => sum + (item.totalAmount ?? 0), 0)
    const paid = list.reduce((sum, item) => sum + (item.paidAmount ?? 0), 0)
    const groups: Record<string, number> = { paid: 0, partial: 0, unpaid: 0, overdue: 0 }
    for (const invoice of list) {
      if (invoice.status === 'PAID') groups.paid++
      else if ((invoice.overdueDays ?? 0) > 0 && invoice.debt > 0) groups.overdue++
      else if ((invoice.paidAmount ?? 0) > 0) groups.partial++
      else groups.unpaid++
    }
    const statusData = [
      { name: 'Đã thanh toán', value: groups.paid, color: '#24B47E' },
      { name: 'Thanh toán một phần', value: groups.partial, color: '#F3B847' },
      { name: 'Chưa thanh toán', value: groups.unpaid, color: '#5299E8' },
      { name: 'Quá hạn', value: groups.overdue, color: '#EB6B79' },
    ].filter((item) => item.value > 0)

    const byPeriod = new Map<string, number>()
    for (const invoice of list) {
      if (invoice.debt > 0) {
        byPeriod.set(invoice.periodName, (byPeriod.get(invoice.periodName) ?? 0) + invoice.debt)
      }
    }
    const periods = Array.from(byPeriod.entries()).slice(-6)
    return {
      collectionRate: total > 0 ? (paid / total) * 100 : 0,
      statusData,
      debtLabels: periods.map(([name]) => name),
      debtSeries: periods.map(([, value]) => value),
    }
  }, [invoices])

  return (
    <div>
      <PageHeader title={`Xin chào, ${data?.resident?.fullName ?? ''}`} subtitle="Tổng quan căn hộ và nghĩa vụ của bạn" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 16 }}>
        <KpiCard label="Căn hộ" value={apartments.length} sub={apartments.length ? `${livingCount} đang ở · ${apartments.length - livingCount} không ở` : 'Chưa có căn hộ liên quan'} icon={<HomeOutlined />} tone="teal" loading={loading} onClick={() => navigate('/resident/apartments')} />
        <KpiCard label="Công nợ" value={money(data?.debt)} sub={`${data?.openInvoices ?? 0} hóa đơn chưa tất toán`} icon={<FileTextOutlined />} tone="orange" loading={loading} spark={invoiceCharts.debtSeries.length > 1 ? invoiceCharts.debtSeries : undefined} onClick={() => navigate('/resident/invoices')} />
        <KpiCard label="Yêu cầu đang xử lý" value={data?.openRequests ?? 0} sub="Phản ánh & bảo trì" icon={<ToolOutlined />} tone="amber" loading={loading} onClick={() => navigate('/resident/maintenance')} />
        <KpiCard label="Thông báo chưa đọc" value={data?.unreadAnnouncements ?? 0} sub="Từ ban quản lý" icon={<BellOutlined />} tone="blue" loading={loading} onClick={() => navigate('/resident/announcements')} />
      </div>
      <div className="bm-finance-split">
        <Panel title="Công nợ theo kỳ" subtitle="Các kỳ có phát sinh công nợ" className="bm-chart-card">
          {invoiceCharts.debtLabels.length ? (
            <ReportChart
              labels={invoiceCharts.debtLabels}
              series={[{ name: 'Công nợ', data: invoiceCharts.debtSeries }]}
              type="line"
              height={250}
            />
          ) : (
            <div className="bm-finance-empty">Chưa có công nợ phát sinh.</div>
          )}
        </Panel>
        <Panel title="Trạng thái hóa đơn" subtitle="Các hóa đơn của căn hộ" className="bm-chart-card">
          {invoiceCharts.statusData.length ? (
            <DonutChart data={invoiceCharts.statusData} centerLabel="Hóa đơn" moneyFormat={false} height={250} />
          ) : (
            <div className="bm-finance-empty">Chưa có hóa đơn.</div>
          )}
        </Panel>
      </div>

      <Panel title="Tiến độ thanh toán" subtitle="Tỷ lệ đã thanh toán trên tổng phải thu">
        <div className="bm-progress-list">
          <ProgressBar
            label="Đã thanh toán"
            percent={invoiceCharts.collectionRate}
            color="#24B47E"
          />
        </div>
      </Panel>

      <Panel title="Thao tác nhanh" subtitle="Các công việc bạn thường làm">
        <div className="bm-finance-shortcuts">
          <button type="button" onClick={() => navigate('/resident/invoices')}>
            <FileTextOutlined />
            <span>Xem hóa đơn</span>
          </button>
          <button type="button" onClick={() => navigate('/resident/payments')}>
            <WalletOutlined />
            <span>Lịch sử thanh toán</span>
          </button>
          <button type="button" onClick={() => navigate('/resident/maintenance')}>
            <ToolOutlined />
            <span>Gửi phản ánh</span>
          </button>
          <button type="button" onClick={() => navigate('/resident/announcements')}>
            <BellOutlined />
            <span>Xem thông báo</span>
          </button>
        </div>
      </Panel>
      <Panel title="Căn hộ của tôi" noPadding>
        <DataTable<Apartment>
          columns={[
            { title: 'Mã căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
            { title: 'Tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
            { title: 'Diện tích', dataIndex: 'area', key: 'area', render: (v: number) => `${v} m²` },
            { title: 'Loại', dataIndex: 'apartmentType', key: 'apartmentType' },
            {
              title: 'Vai trò của bạn',
              key: 'role',
              render: (_: unknown, record: Apartment) => {
                const role = residentApartmentRole(record)
                return <Tag color={record.isHead ? 'success' : record.relationType === 'OWNER' ? 'blue' : record.relationType === 'TENANT' ? 'gold' : 'default'} style={{ marginInlineEnd: 0 }}>{role}</Tag>
              },
            },
            {
              title: 'Cư trú',
              key: 'living',
              render: (_: unknown, record: Apartment) => (
                <Tag color={record.isLiving ? 'success' : 'default'} style={{ marginInlineEnd: 0 }}>{residentApartmentLiving(record)}</Tag>
              ),
            },
            { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
            { title: 'Trạng thái căn hộ', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={apartments}
          loading={loading}
          pagination={false}
        />
      </Panel>
    </div>
  )
}
