import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Descriptions, Spin, Tabs } from 'antd'
import { ArrowLeftOutlined, PhoneOutlined, UserOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import {
  date,
  dateTime,
  money,
  priorityLabels,
  relationshipLabels,
  vehicleTypeLabels,
} from '../../lib/format'
import type { AuditLog, Invoice, MaintenanceRequest, Resident, Vehicle } from '../../types'

type Detail = Resident & {
  invoiceList?: Invoice[]
  debt?: number
  vehicleList?: Vehicle[]
  apartmentResidents?: Resident[]
  requestList?: MaintenanceRequest[]
  history?: AuditLog[]
}

export function ResidentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, loading, error } = useFetch<Detail>(id ? `/residents/${id}` : null)

  if (error) return <Alert type="error" showIcon title={error} />
  if (loading || !data) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={data.fullName}
        subtitle={`${data.code} · ${relationshipLabels[data.relationship ?? ''] ?? data.relationship ?? ''} · Căn hộ ${data.apartmentCode || 'chưa liên kết'}`}
        actions={
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/residents')}>
            Quay lại
          </Button>
        }
      />

      <Panel>
        <div className="bm-detail-hero" style={{ padding: 16 }}>
          <div className="bm-inline">
            <div className="bm-detail-icon">
              <UserOutlined />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{data.fullName}</div>
              <div className="bm-small bm-muted">
                <PhoneOutlined /> {data.phone || 'Chưa có số điện thoại'} · {data.email || 'Chưa có email'}
              </div>
            </div>
          </div>
          <StatusTag status={data.status} />
        </div>
        <div className="bm-meta-grid">
          <div className="bm-meta-item">
            <span>Mã cư dân</span>
            <strong>{data.code}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Căn hộ</span>
            <strong>{data.apartmentCode || '—'}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Tòa nhà</span>
            <strong>{data.buildingCode || '—'}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Ngày bắt đầu</span>
            <strong>{date(data.startDate)}</strong>
          </div>
        </div>
      </Panel>

      <div style={{ marginTop: 14 }}>
        <Panel noPadding>
          <Tabs
            style={{ padding: '0 16px 10px' }}
            items={[
              {
                key: 'profile',
                label: 'Thông tin cá nhân',
                children: (
                  <Descriptions column={2} size="small" bordered style={{ marginTop: 6 }}>
                    <Descriptions.Item label="Mã cư dân">{data.code}</Descriptions.Item>
                    <Descriptions.Item label="Họ tên">{data.fullName}</Descriptions.Item>
                    <Descriptions.Item label="Điện thoại">{data.phone || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Email">{data.email || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Quan hệ">{relationshipLabels[data.relationship ?? ''] ?? '—'}</Descriptions.Item>
                    <Descriptions.Item label="Trạng thái">
                      <StatusTag status={data.status} />
                    </Descriptions.Item>
                    <Descriptions.Item label="Ngày bắt đầu">{date(data.startDate)}</Descriptions.Item>
                    <Descriptions.Item label="Ngày kết thúc">{date(data.endDate)}</Descriptions.Item>
                  </Descriptions>
                ),
              },
              {
                key: 'apartments',
                label: `Căn hộ liên quan (${data.apartmentResidents?.length ?? 0})`,
                children: (
                  <DataTable<Resident>
                    columns={[
                      { title: 'Họ tên', dataIndex: 'fullName', width: 180 },
                      { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 100 },
                      { title: 'Quan hệ', dataIndex: 'relationship', width: 120, render: (value) => relationshipLabels[value] ?? value },
                      { title: 'Bắt đầu', dataIndex: 'startDate', width: 120, render: (value) => date(value) },
                      { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.apartmentResidents ?? []}
                    pagination={false}
                    onRow={(record) => ({ onClick: () => record.id !== data.id && navigate(`/admin/residents/${record.id}`) })}
                  />
                ),
              },
              {
                key: 'invoices',
                label: `Hóa đơn & công nợ (${data.invoiceList?.length ?? 0})`,
                children: (
                  <>
                    <div className="bm-note" style={{ marginBottom: 10 }}>
                      Công nợ hiện tại của căn hộ: <strong style={{ color: (data.debt ?? 0) > 0 ? '#E45151' : '#18A66A' }}>{money(data.debt)}</strong>
                    </div>
                    <DataTable<Invoice>
                      columns={[
                        { title: 'Mã hóa đơn', dataIndex: 'code', width: 180 },
                        { title: 'Kỳ', dataIndex: 'periodName', width: 120 },
                        { title: 'Hạn', dataIndex: 'dueDate', width: 110, render: (value) => date(value) },
                        { title: 'Tổng', dataIndex: 'totalAmount', width: 130, align: 'right', render: (value) => money(value) },
                        { title: 'Đã trả', dataIndex: 'paidAmount', width: 130, align: 'right', render: (value) => money(value) },
                        { title: 'Còn nợ', dataIndex: 'debt', width: 130, align: 'right', render: (value) => money(value) },
                        { title: 'Trạng thái', dataIndex: 'status', width: 140, render: (value) => <StatusTag status={value} /> },
                      ]}
                      data={data.invoiceList ?? []}
                      onRow={(record) => ({ onClick: () => navigate(`/admin/invoices/${record.id}`) })}
                      emptyText="Chưa có hóa đơn"
                    />
                  </>
                ),
              },
              {
                key: 'vehicles',
                label: `Phương tiện (${data.vehicleList?.length ?? 0})`,
                children: (
                  <DataTable<Vehicle>
                    columns={[
                      { title: 'Biển số', dataIndex: 'plateNumber', width: 120 },
                      { title: 'Loại', dataIndex: 'vehicleType', width: 110, render: (value) => vehicleTypeLabels[value] ?? value },
                      { title: 'Mã thẻ', dataIndex: 'cardCode', width: 110 },
                      { title: 'Chỗ đỗ', dataIndex: 'slot', width: 100 },
                      { title: 'Ngày đăng ký', dataIndex: 'registeredAt', width: 120, render: (value) => date(value) },
                      { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.vehicleList ?? []}
                    pagination={false}
                  />
                ),
              },
              {
                key: 'requests',
                label: `Yêu cầu dịch vụ (${data.requestList?.length ?? 0})`,
                children: (
                  <DataTable<MaintenanceRequest>
                    columns={[
                      { title: 'Mã', dataIndex: 'code', width: 120 },
                      { title: 'Tiêu đề', dataIndex: 'title', width: 240 },
                      { title: 'Danh mục', dataIndex: 'category', width: 120 },
                      { title: 'Ưu tiên', dataIndex: 'priority', width: 110, render: (value) => priorityLabels[value] ?? value },
                      { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
                      { title: 'Ngày tạo', dataIndex: 'createdAt', width: 150, render: (value) => dateTime(value) },
                    ]}
                    data={data.requestList ?? []}
                    onRow={(record) => ({ onClick: () => navigate(`/admin/requests/${record.id}`) })}
                  />
                ),
              },
              {
                key: 'history',
                label: `Lịch sử cư trú (${data.history?.length ?? 0})`,
                children: (
                  <DataTable<AuditLog>
                    columns={[
                      { title: 'Thời gian', dataIndex: 'createdAt', width: 155, render: (value) => dateTime(value) },
                      { title: 'Người thực hiện', dataIndex: 'username', width: 130 },
                      { title: 'Thao tác', dataIndex: 'action', width: 220 },
                      { title: 'Chi tiết', dataIndex: 'details', ellipsis: true },
                      { title: 'Kết quả', dataIndex: 'result', width: 100, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.history ?? []}
                    pagination={false}
                    emptyText="Chưa có lịch sử"
                  />
                ),
              },
            ]}
          />
        </Panel>
      </div>
    </>
  )
}
