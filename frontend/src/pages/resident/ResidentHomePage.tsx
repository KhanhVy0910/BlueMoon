import { useNavigate } from 'react-router-dom'
import { BellOutlined, FileTextOutlined, HomeOutlined, ToolOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { money } from '../../lib/format'
import type { Apartment, ResidentHome } from '../../types'

export function ResidentHomePage() {
  const navigate = useNavigate()
  const { data, loading } = useFetch<ResidentHome>('/resident/home')

  return (
    <div>
      <PageHeader title={`Xin chào, ${data?.resident?.fullName ?? ''}`} subtitle="Tổng quan căn hộ và nghĩa vụ của bạn" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 16 }}>
        <KpiCard label="Căn hộ" value={data?.apartments?.length ?? 0} sub="Số căn hộ liên quan" icon={<HomeOutlined />} tone="teal" loading={loading} onClick={() => navigate('/resident/apartments')} />
        <KpiCard label="Công nợ" value={money(data?.debt)} sub={`${data?.openInvoices ?? 0} hóa đơn chưa tất toán`} icon={<FileTextOutlined />} tone="orange" loading={loading} onClick={() => navigate('/resident/invoices')} />
        <KpiCard label="Yêu cầu đang xử lý" value={data?.openRequests ?? 0} sub="Phản ánh & bảo trì" icon={<ToolOutlined />} tone="amber" loading={loading} onClick={() => navigate('/resident/maintenance')} />
        <KpiCard label="Thông báo chưa đọc" value={data?.unreadAnnouncements ?? 0} sub="Từ ban quản lý" icon={<BellOutlined />} tone="blue" loading={loading} onClick={() => navigate('/resident/announcements')} />
      </div>
      <Panel title="Căn hộ của tôi" noPadding>
        <DataTable<Apartment>
          columns={[
            { title: 'Mã căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
            { title: 'Tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
            { title: 'Diện tích', dataIndex: 'area', key: 'area', render: (v: number) => `${v} m²` },
            { title: 'Loại', dataIndex: 'apartmentType', key: 'apartmentType' },
            { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={data?.apartments ?? []}
          loading={loading}
          pagination={false}
        />
      </Panel>
    </div>
  )
}
