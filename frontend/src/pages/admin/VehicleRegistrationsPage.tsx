import { App as AntApp, Button } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { date, vehicleTypeLabels } from '../../lib/format'
import type { Apartment, Resident, Vehicle, VehicleRegistration } from '../../types'

export function VehicleRegistrationsPage() {
  const { message } = AntApp.useApp()
  const vehicles = useLookup<Vehicle>('/vehicles')
  const residents = useLookup<Resident>('/residents')
  const apartments = useLookup<Apartment>('/apartments')

  const approve = async (record: VehicleRegistration, reload: () => void) => {
    try {
      await api.patch(`/vehicle-registrations/${record.id}/approve`)
      message.success('Đã duyệt đăng ký')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const end = async (record: VehicleRegistration, reload: () => void) => {
    try {
      await api.patch(`/vehicle-registrations/${record.id}/end`)
      message.success('Đã kết thúc đăng ký')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<VehicleRegistration>
      title="Đăng ký xe"
      subtitle="Duyệt và theo dõi đăng ký gửi xe của cư dân"
      listUrl="/vehicle-registrations"
      createUrl="/vehicle-registrations"
      fields={[
        { name: 'vehicleId', label: 'Xe', type: 'select', required: true, options: vehicles.map((v) => ({ label: `${v.licensePlate} · ${vehicleTypeLabels[v.vehicleType] ?? v.vehicleType}`, value: v.id })) },
        { name: 'residentId', label: 'Cư dân', type: 'select', required: true, options: residents.map((r) => ({ label: `${r.residentCode} · ${r.fullName}`, value: r.id })) },
        { name: 'apartmentId', label: 'Căn hộ', type: 'select', required: true, options: apartments.map((a) => ({ label: a.apartmentCode, value: a.id })) },
        { name: 'startDate', label: 'Từ ngày', type: 'date', required: true },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      columns={[
        { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate' },
        { title: 'Loại', dataIndex: 'vehicleType', key: 'vehicleType', render: (v: string) => vehicleTypeLabels[v] ?? v },
        { title: 'Cư dân', dataIndex: 'residentName', key: 'residentName' },
        { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
        { title: 'Từ ngày', dataIndex: 'startDate', key: 'startDate', render: (v: string) => date(v) },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={(record, reload) => (
        <>
          {record.status === 'PENDING' ? (
            <Button size="small" type="link" onClick={() => approve(record, reload)}>Duyệt</Button>
          ) : null}
          {record.status !== 'ENDED' ? (
            <Button size="small" type="link" danger onClick={() => end(record, reload)}>Kết thúc</Button>
          ) : null}
        </>
      )}
    />
  )
}
