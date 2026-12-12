import { useNavigate } from 'react-router-dom'
import { BankOutlined, FileTextOutlined, HomeOutlined, TeamOutlined, ToolOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, money } from '../../lib/format'
import type { DashboardSummary, Invoice } from '../../types'

export function DashboardPage() {
  const navigate = useNavigate()
  const { data, loading } = useFetch<DashboardSummary>('/dashboard')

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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 16 }}>
        <KpiCard label="Căn hộ" value={data?.apartments ?? 0} sub={`${data?.occupied ?? 0} đang sử dụng · ${data?.vacant ?? 0} trống`} icon={<HomeOutlined />} tone="teal" loading={loading} onClick={() => navigate('/admin/apartments')} />
        <KpiCard label="Cư dân" value={data?.residents ?? 0} sub="Hồ sơ cư dân đang quản lý" icon={<TeamOutlined />} tone="blue" loading={loading} onClick={() => navigate('/admin/residents')} />
        <KpiCard label="Công nợ" value={compactMoney(data?.debt)} sub={`${data?.unpaidInvoices ?? 0} hóa đơn chưa thu đủ`} icon={<WalletOutlined />} tone="orange" loading={loading} onClick={() => navigate('/admin/finance/debts')} />
        <KpiCard label="Chờ xử lý" value={(data?.pendingPayments ?? 0) + (data?.pendingMaintenance ?? 0)} sub={`${data?.pendingPayments ?? 0} thanh toán · ${data?.pendingMaintenance ?? 0} bảo trì`} icon={<ToolOutlined />} tone="amber" loading={loading} onClick={() => navigate('/admin/maintenance')} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 16 }}>
        <KpiCard label="Hóa đơn quá hạn" value={data?.overdueInvoices ?? 0} sub="Cần nhắc thu" icon={<FileTextOutlined />} tone="red" loading={loading} />
        <KpiCard label="Chỉ số chờ duyệt" value={data?.pendingReadings ?? 0} sub="Điện nước" icon={<BankOutlined />} tone="green" loading={loading} onClick={() => navigate('/admin/meter-readings')} />
        <KpiCard label="Đã thu" value={compactMoney(data?.invoicePaid)} sub={`Tổng phát hành ${compactMoney(data?.invoiceTotal)}`} icon={<WalletOutlined />} tone="teal" loading={loading} />
      </div>
      <Panel title="Hóa đơn gần đây" noPadding>
        <DataTable<Invoice> columns={columns} data={data?.recentInvoices ?? []} loading={loading} pagination={false} />
      </Panel>
    </div>
  )
}
