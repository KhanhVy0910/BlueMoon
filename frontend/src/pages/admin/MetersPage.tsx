import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import { date, meterTypeLabels, number } from '../../lib/format'
import type { Apartment, Meter } from '../../types'

export function MetersPage() {
  const apartments = useLookup<Apartment>('/apartments')
  const apartmentOptions = apartments.map((a) => ({ label: a.apartmentCode, value: a.id }))

  return (
    <EntityPage<Meter>
      title="Công tơ"
      subtitle="Mỗi căn hộ có tối đa một công tơ điện và một công tơ nước đang hoạt động"
      listUrl="/meters"
      createUrl="/meters"
      updateUrl={(id) => `/meters/${id}`}
      fields={[
        { name: 'apartmentId', label: 'Căn hộ', type: 'select', required: true, options: apartmentOptions },
        { name: 'meterType', label: 'Loại công tơ', type: 'select', required: true, options: [
          { label: 'Điện', value: 'ELECTRICITY' }, { label: 'Nước', value: 'WATER' },
        ] },
        { name: 'meterCode', label: 'Mã công tơ (để trống tự sinh)' },
        { name: 'initialReading', label: 'Chỉ số đầu', type: 'number', min: 0 },
        { name: 'installedDate', label: 'Ngày lắp', type: 'date' },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Hoạt động', value: 'ACTIVE' }, { label: 'Ngừng', value: 'INACTIVE' }, { label: 'Đã thay', value: 'REPLACED' },
        ] },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      initialValues={(r) => ({
        apartmentId: r.apartmentId, meterType: r.meterType, meterCode: r.meterCode,
        initialReading: r.initialReading, installedDate: r.installedDate, status: r.status, note: r.note,
      })}
      columns={[
        { title: 'Mã công tơ', dataIndex: 'meterCode', key: 'meterCode' },
        { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
        { title: 'Loại', dataIndex: 'meterType', key: 'meterType', render: (v: string) => meterTypeLabels[v] ?? v },
        { title: 'Chỉ số đầu', dataIndex: 'initialReading', key: 'initialReading', render: (v: number) => number(v) },
        { title: 'Ngày lắp', dataIndex: 'installedDate', key: 'installedDate', render: (v: string) => date(v) },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
    />
  )
}
