import { App as AntApp, Button } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, usageTypeLabels } from '../../lib/format'
import type { AccessCard, Apartment, CardAssignment, Resident, VehicleRegistration } from '../../types'

export function CardAssignmentsPage() {
  const { message } = AntApp.useApp()
  const cards = useLookup<AccessCard>('/access-cards')
  const residents = useLookup<Resident>('/residents')
  const apartments = useLookup<Apartment>('/apartments')
  const activeRegistrations = useLookup<VehicleRegistration>('/vehicle-registrations?status=ACTIVE')

  const end = async (record: CardAssignment, reload: () => void) => {
    try {
      await api.patch(`/card-assignments/${record.id}/end`, { endReason: 'RETURNED' })
      message.success('Đã kết thúc cấp thẻ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<CardAssignment>
      title="Phân thẻ"
      subtitle="Cấp và thu hồi thẻ cho cư dân"
      listUrl="/card-assignments"
      createUrl="/card-assignments"
      fields={[
        { name: 'cardId', label: 'Thẻ', type: 'select', required: true, options: cards.filter((c) => c.status === 'AVAILABLE').map((c) => ({ label: c.cardCode, value: c.id })) },
        { name: 'residentId', label: 'Cư dân', type: 'select', required: true, options: residents.map((r) => ({ label: `${r.residentCode} · ${r.fullName}`, value: r.id })) },
        { name: 'apartmentId', label: 'Căn hộ', type: 'select', required: true, options: apartments.map((a) => ({ label: a.apartmentCode, value: a.id })) },
        { name: 'usageType', label: 'Mục đích', type: 'select', required: true, options: [
          { label: 'Thang máy', value: 'ELEVATOR' },
          { label: 'Gửi xe', value: 'PARKING' },
          { label: 'Đa năng', value: 'MULTI_PURPOSE' },
        ] },
        { name: 'vehicleRegistrationId', label: 'Đăng ký xe (nếu gửi xe)', type: 'select', options: activeRegistrations.map((r) => ({ label: `${r.licensePlate} · ${r.apartmentCode}`, value: r.id })) },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      columns={[
        { title: 'Thẻ', dataIndex: 'cardCode', key: 'cardCode' },
        { title: 'Cư dân', dataIndex: 'residentName', key: 'residentName' },
        { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
        { title: 'Mục đích', dataIndex: 'usageType', key: 'usageType', render: (v: string) => usageTypeLabels[v] ?? v },
        { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate' },
        { title: 'Cấp lúc', dataIndex: 'issuedAt', key: 'issuedAt', render: (v: string) => dateTime(v) },
        { title: 'Kết thúc', dataIndex: 'endedAt', key: 'endedAt', render: (v: string) => dateTime(v) },
      ]}
      extraActions={(record, reload) =>
        !record.endedAt ? (
          <Button size="small" type="link" danger onClick={() => end(record, reload)}>Thu hồi</Button>
        ) : null
      }
    />
  )
}
