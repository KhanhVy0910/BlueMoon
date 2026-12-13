import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import type { Building, Floor } from '../../types'

export function FloorsPage() {
  const buildings = useLookup<Building>('/buildings')
  const buildingOptions = buildings.map((b) => ({ label: `${b.code} · ${b.name}`, value: b.id }))

  return (
    <EntityPage<Floor>
      title="Tầng"
      subtitle="Quản lý tầng theo từng tòa nhà"
      listUrl="/floors"
      createUrl="/floors"
      updateUrl={(id) => `/floors/${id}`}
      deleteUrl={(id) => `/floors/${id}`}
      canDelete
      fields={[
        { name: 'buildingId', label: 'Tòa nhà', type: 'select', required: true, options: buildingOptions },
        { name: 'floorNumber', label: 'Số tầng', type: 'number', required: true, min: 1 },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Đang hoạt động', value: 'ACTIVE' },
          { label: 'Ngừng hoạt động', value: 'INACTIVE' },
        ] },
      ]}
      initialValues={(r) => ({ buildingId: r.buildingId, floorNumber: r.floorNumber, status: r.status })}
      columns={[
        { title: 'Tòa nhà', dataIndex: 'buildingCode', key: 'buildingCode' },
        { title: 'Số tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
        { title: 'Căn hộ', dataIndex: 'apartmentCount', key: 'apartmentCount' },
        { title: 'Đang sử dụng', dataIndex: 'occupied', key: 'occupied' },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
    />
  )
}
