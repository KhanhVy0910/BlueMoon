import { App as AntApp, Button } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { money } from '../../lib/format'
import type { Apartment, Floor } from '../../types'

export function ApartmentsPage() {
  const { message } = AntApp.useApp()
  const floors = useLookup<Floor>('/floors')
  const floorOptions = floors.map((f) => ({
    label: `${f.buildingCode}-${f.floorNumber}`,
    value: f.id,
  }))

  const changeStatus = async (record: Apartment, status: string, reload: () => void) => {
    try {
      await api.patch(`/apartments/${record.id}/status`, { status })
      message.success('Đã cập nhật trạng thái căn hộ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<Apartment>
      title="Căn hộ"
      subtitle="Quản lý căn hộ theo tầng và tòa nhà"
      listUrl="/apartments"
      createUrl="/apartments"
      updateUrl={(id) => `/apartments/${id}`}
      fields={[
        { name: 'apartmentCode', label: 'Mã căn hộ', required: true },
        { name: 'floorId', label: 'Tầng', type: 'select', required: true, options: floorOptions },
        { name: 'area', label: 'Diện tích (m²)', type: 'number', required: true, min: 1 },
        { name: 'apartmentType', label: 'Loại căn hộ', required: true },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      initialValues={(r) => ({ apartmentCode: r.apartmentCode, floorId: r.floorId, area: r.area, apartmentType: r.apartmentType, note: r.note })}
      columns={[
        { title: 'Mã căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
        { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
        { title: 'Tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
        { title: 'Diện tích', dataIndex: 'area', key: 'area', render: (v: number) => `${v} m²` },
        { title: 'Loại', dataIndex: 'apartmentType', key: 'apartmentType' },
        { title: 'Chủ hộ', dataIndex: 'headName', key: 'headName' },
        { title: 'Cư dân', dataIndex: 'residentCount', key: 'residentCount' },
        { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={(record, reload) => (
        <Button size="small" type="link" onClick={() => changeStatus(record, record.status === 'OCCUPIED' ? 'VACANT' : 'OCCUPIED', reload)}>
          {record.status === 'OCCUPIED' ? 'Trống' : 'Ở'}
        </Button>
      )}
    />
  )
}
