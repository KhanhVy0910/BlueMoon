import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Descriptions, Progress, Spin, Tabs } from 'antd'
import { ArrowLeftOutlined, HomeOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import {
  compactMoney,
  date,
  dateTime,
  money,
  number,
  priorityLabels,
  relationshipLabels,
  vehicleTypeLabels,
} from '../../lib/format'
import type { Apartment, AuditLog, Invoice, MaintenanceRequest, Resident, Vehicle } from '../../types'

type Detail = Apartment & {
  residentList?: Resident[]
  invoiceList?: Invoice[]
  vehicleList?: Vehicle[]
  requestList?: MaintenanceRequest[]
  history?: AuditLog[]
}

export function ApartmentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, loading, error } = useFetch<Detail>(id ? `/apartments/${id}` : null)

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
        title={`Căn hộ ${data.code}`}
        subtitle={`${data.buildingName} · Tầng ${data.floorNumber} · ${data.area} m² · ${data.type}`}
        actions={
          <>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/apartments')}>
              Quay lại
            </Button>
            <Button icon={<HomeOutlined />} onClick={() => navigate(`/admin/residents?apartmentId=${data.id}`)}>
              Xem cư dân
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-detail-hero" style={{ padding: 16 }}>
          <div className="bm-inline">
            <div className="bm-detail-icon">
              <HomeOutlined />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>Căn hộ {data.code}</div>
              <div className="bm-small bm-muted">
                {data.buildingName} · Tầng {data.floorNumber} · Chủ sở hữu: {data.ownerName}
              </div>
            </div>
          </div>
          <StatusTag status={data.status} />
        </div>
        <div className="bm-meta-grid">
          <div className="bm-meta-item">
            <span>Diện tích</span>
            <strong>{data.area} m²</strong>
          </div>
          <div className="bm-meta-item">
            <span>Loại căn hộ</span>
            <strong>{data.type}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Số cư dân</span>
            <strong>{number(data.residentCount)}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Công nợ hiện tại</span>
            <strong style={{ color: (data.debt ?? 0) > 0 ? '#E45151' : undefined }}>{money(data.debt)}</strong>
          </div>
        </div>
        <div style={{ padding: '0 16px 16px' }}>
          <div className="bm-inline" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <span className="bm-small bm-muted">Tình trạng cư trú</span>
            <span className="bm-small">
              {data.residentCount ? `${data.residentCount} người đang cư trú` : 'Chưa có người cư trú'}
            </span>
          </div>
          <Progress
            percent={data.residentCount ? 100 : 0}
            strokeColor="#18A66A"
            railColor="#F0F2F5"
            showInfo={false}
          />
        </div>
      </Panel>

      <div style={{ marginTop: 14 }}>
        <Panel noPadding>
          <Tabs
            style={{ padding: '0 16px 10px' }}
            items={[
              {
                key: 'residents',
                label: `Cư dân (${data.residentList?.length ?? 0})`,
                children: (
                  <DataTable<Resident>
                    columns={[
                      { title: 'Mã cư dân', dataIndex: 'code', width: 100 },
                      { title: 'Họ tên', dataIndex: 'fullName', width: 180 },
                      { title: 'Quan hệ', dataIndex: 'relationship', width: 120, render: (value) => relationshipLabels[value] ?? value },
                      { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
                      { title: 'Bắt đầu', dataIndex: 'startDate', width: 110, render: (value) => date(value) },
                      { title: 'Kết thúc', dataIndex: 'endDate', width: 110, render: (value) => date(value) },
                      { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.residentList ?? []}
                    pagination={false}
                    onRow={(record) => ({ onClick: () => navigate(`/admin/residents/${record.id}`) })}
                    emptyText="Căn hộ chưa có cư dân"
                  />
                ),
              },
              {
                key: 'invoices',
                label: `Hóa đơn (${data.invoiceList?.length ?? 0})`,
                children: (
                  <DataTable<Invoice>
                    columns={[
                      { title: 'Mã hóa đơn', dataIndex: 'code', width: 180 },
                      { title: 'Kỳ', dataIndex: 'periodName', width: 120 },
                      { title: 'Hạn thanh toán', dataIndex: 'dueDate', width: 130, render: (value) => date(value) },
                      { title: 'Tổng tiền', dataIndex: 'totalAmount', width: 130, align: 'right', render: (value) => money(value) },
                      { title: 'Đã trả', dataIndex: 'paidAmount', width: 130, align: 'right', render: (value) => money(value) },
                      {
                        title: 'Còn nợ',
                        dataIndex: 'debt',
                        width: 130,
                        align: 'right',
                        render: (value: number) => <span style={{ color: value > 0 ? '#E45151' : undefined }}>{money(value)}</span>,
                      },
                      { title: 'Trạng thái', dataIndex: 'status', width: 140, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.invoiceList ?? []}
                    onRow={(record) => ({ onClick: () => navigate(`/admin/invoices/${record.id}`) })}
                    emptyText="Chưa có hóa đơn"
                  />
                ),
              },
              {
                key: 'vehicles',
                label: `Phương tiện (${data.vehicleList?.length ?? 0})`,
                children: (
                  <DataTable<Vehicle>
                    columns={[
                      { title: 'Biển số', dataIndex: 'plateNumber', width: 120 },
                      { title: 'Loại xe', dataIndex: 'vehicleType', width: 110, render: (value) => vehicleTypeLabels[value] ?? value },
                      { title: 'Chủ xe', dataIndex: 'ownerName', width: 170 },
                      { title: 'Mã thẻ', dataIndex: 'cardCode', width: 110 },
                      { title: 'Chỗ đỗ', dataIndex: 'slot', width: 100 },
                      { title: 'Ngày đăng ký', dataIndex: 'registeredAt', width: 120, render: (value) => date(value) },
                      { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.vehicleList ?? []}
                    pagination={false}
                    emptyText="Chưa đăng ký phương tiện"
                  />
                ),
              },
              {
                key: 'requests',
                label: `Yêu cầu (${data.requestList?.length ?? 0})`,
                children: (
                  <DataTable<MaintenanceRequest>
                    columns={[
                      { title: 'Mã yêu cầu', dataIndex: 'code', width: 120 },
                      { title: 'Tiêu đề', dataIndex: 'title', width: 240 },
                      { title: 'Loại sự cố', dataIndex: 'category', width: 120 },
                      { title: 'Ưu tiên', dataIndex: 'priority', width: 110, render: (value) => priorityLabels[value] ?? value },
                      { title: 'Phụ trách', dataIndex: 'assignedTo', width: 150 },
                      { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
                      { title: 'Ngày tạo', dataIndex: 'createdAt', width: 150, render: (value) => dateTime(value) },
                    ]}
                    data={data.requestList ?? []}
                    onRow={(record) => ({ onClick: () => navigate(`/admin/requests/${record.id}`) })}
                    emptyText="Chưa có yêu cầu"
                  />
                ),
              },
              {
                key: 'history',
                label: `Lịch sử (${data.history?.length ?? 0})`,
                children: (
                  <DataTable<AuditLog>
                    columns={[
                      { title: 'Thời gian', dataIndex: 'createdAt', width: 155, render: (value) => dateTime(value) },
                      { title: 'Người thực hiện', dataIndex: 'username', width: 140 },
                      { title: 'Thao tác', dataIndex: 'action', width: 220 },
                      { title: 'Chi tiết', dataIndex: 'details', ellipsis: true },
                      { title: 'Kết quả', dataIndex: 'result', width: 110, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.history ?? []}
                    pagination={false}
                    emptyText="Chưa có lịch sử thay đổi"
                  />
                ),
              },
            ]}
          />
        </Panel>
      </div>

      <div style={{ marginTop: 14 }} className="bm-grid bm-grid-2">
        <Panel title="Thông tin chung" subtitle="Dữ liệu cấu trúc căn hộ">
          <Descriptions column={1} size="small" colon={false}>
            <Descriptions.Item label="Mã căn hộ">{data.code}</Descriptions.Item>
            <Descriptions.Item label="Tòa nhà">{data.buildingName}</Descriptions.Item>
            <Descriptions.Item label="Tầng">{data.floorNumber}</Descriptions.Item>
            <Descriptions.Item label="Diện tích">{data.area} m²</Descriptions.Item>
            <Descriptions.Item label="Loại căn hộ">{data.type}</Descriptions.Item>
            <Descriptions.Item label="Chủ sở hữu">{data.ownerName}</Descriptions.Item>
          </Descriptions>
        </Panel>
        <Panel title="Tài chính căn hộ" subtitle="Tổng hợp công nợ hiện tại">
          <div className="bm-stack">
            <div className="bm-note">
              <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
                <span>Tổng công nợ</span>
                <strong style={{ fontSize: 18, color: (data.debt ?? 0) > 0 ? '#E45151' : '#18A66A' }}>
                  {compactMoney(data.debt)}
                </strong>
              </div>
            </div>
            <Button type="primary" onClick={() => navigate(`/admin/invoices?apartmentId=${data.id}`)}>
              Xem hóa đơn của căn hộ
            </Button>
          </div>
        </Panel>
      </div>
    </>
  )
}
