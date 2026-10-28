import { Alert, Descriptions, Spin } from 'antd'
import { HomeOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { date, relationshipLabels, vehicleTypeLabels } from '../../lib/format'
import type { Apartment, Resident, Vehicle } from '../../types'

type Detail = Apartment & {
  residentList?: Resident[]
  vehicleList?: Vehicle[]
}

export function ResidentApartmentsPage() {
  const { data, loading, error } = useFetch<Detail>('/resident/apartments')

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
      <PageHeader title="Căn hộ của tôi" subtitle="Thông tin căn hộ, cư dân đang sinh sống và phương tiện đăng ký." />
      <div className="bm-apartment-banner">
        <div>
          <div style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: 'rgba(255,255,255,.6)' }}>
            Blue Moon Residence
          </div>
          <h2>Căn hộ {data.code}</h2>
          <p>
            {data.buildingName} · Tầng {data.floorNumber} · {data.type} · {data.area} m²
          </p>
        </div>
        <div className="bm-apartment-metrics">
          <div>
            <span>Chủ sở hữu</span>
            <strong>{data.ownerName}</strong>
          </div>
          <div>
            <span>Số cư dân</span>
            <strong>{data.residentCount}</strong>
          </div>
          <div>
            <span>Trạng thái</span>
            <strong>{data.status === 'OCCUPIED' ? 'Đang sử dụng' : data.status}</strong>
          </div>
        </div>
      </div>

      <div className="bm-grid bm-grid-2" style={{ marginTop: 14 }}>
        <Panel title="Thông tin căn hộ" subtitle="Dữ liệu do ban quản lý cập nhật">
          <Descriptions column={2} size="small" colon={false}>
            <Descriptions.Item label="Mã căn hộ">{data.code}</Descriptions.Item>
            <Descriptions.Item label="Tòa nhà">{data.buildingName}</Descriptions.Item>
            <Descriptions.Item label="Tầng">{data.floorNumber}</Descriptions.Item>
            <Descriptions.Item label="Diện tích">{data.area} m²</Descriptions.Item>
            <Descriptions.Item label="Loại căn hộ">{data.type}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <StatusTag status={data.status} />
            </Descriptions.Item>
            <Descriptions.Item label="Chủ sở hữu">{data.ownerName}</Descriptions.Item>
            <Descriptions.Item label="Số cư dân">{data.residentCount}</Descriptions.Item>
          </Descriptions>
          <div className="bm-note" style={{ marginTop: 10 }}>
            <HomeOutlined /> Nếu thông tin căn hộ hoặc chủ sở hữu chưa chính xác, vui lòng liên hệ ban quản lý để được
            cập nhật.
          </div>
        </Panel>

        <Panel title="Cư dân đang cư trú" subtitle={`${data.residentList?.length ?? 0} người`} noPadding>
          <DataTable<Resident>
            columns={[
              { title: 'Họ tên', dataIndex: 'fullName', width: 160 },
              { title: 'Quan hệ', dataIndex: 'relationship', width: 120, render: (value) => relationshipLabels[value] ?? value },
              { title: 'Bắt đầu', dataIndex: 'startDate', width: 110, render: (value) => date(value) },
              { title: 'Trạng thái', dataIndex: 'status', width: 110, render: (value) => <StatusTag status={value} /> },
            ]}
            data={data.residentList ?? []}
            pagination={false}
            scrollX={false}
            emptyText="Chưa có thông tin cư dân"
          />
        </Panel>
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel title="Phương tiện đã đăng ký" subtitle="Phương tiện đang sử dụng dịch vụ gửi xe" noPadding>
          <DataTable<Vehicle>
            columns={[
              { title: 'Biển số', dataIndex: 'plateNumber', width: 120 },
              { title: 'Loại xe', dataIndex: 'vehicleType', width: 120, render: (value) => vehicleTypeLabels[value] ?? value },
              { title: 'Chủ phương tiện', dataIndex: 'ownerName', width: 170 },
              { title: 'Mã thẻ', dataIndex: 'cardCode', width: 120 },
              { title: 'Chỗ đỗ', dataIndex: 'slot', width: 110 },
              { title: 'Ngày đăng ký', dataIndex: 'registeredAt', width: 130, render: (value) => date(value) },
              { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
            ]}
            data={data.vehicleList ?? []}
            pagination={false}
            emptyText="Chưa đăng ký phương tiện"
          />
        </Panel>
      </div>
    </>
  )
}
