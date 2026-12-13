import { App as AntApp, Button } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import type { Apartment, Household } from '../../types'

export function HouseholdsPage() {
  const { message } = AntApp.useApp()
  const apartments = useLookup<Apartment>('/apartments')
  const apartmentOptions = apartments.map((a) => ({ label: `${a.apartmentCode} · ${a.buildingCode ?? ''}`, value: a.id }))

  const close = async (record: Household, reload: () => void) => {
    try {
      await api.patch(`/households/${record.id}/close`)
      message.success('Đã đóng hộ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<Household>
      title="Hộ gia đình"
      subtitle="Mỗi căn hộ có tối đa một hộ đang hoạt động"
      listUrl="/households"
      createUrl="/households"
      updateUrl={(id) => `/households/${id}`}
      fields={[
        { name: 'apartmentId', label: 'Căn hộ', type: 'select', required: true, options: apartmentOptions },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Đang hoạt động', value: 'ACTIVE' },
          { label: 'Đã đóng', value: 'CLOSED' },
        ] },
      ]}
      initialValues={(r) => ({ apartmentId: r.apartmentId, status: r.status })}
      columns={[
        { title: 'Mã hộ', dataIndex: 'householdCode', key: 'householdCode' },
        { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
        { title: 'Chủ hộ', dataIndex: 'headName', key: 'headName' },
        { title: 'Thành viên', dataIndex: 'memberCount', key: 'memberCount' },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={(record, reload) =>
        record.status === 'ACTIVE' ? (
          <Button size="small" type="link" onClick={() => close(record, reload)}>Đóng hộ</Button>
        ) : null
      }
    />
  )
}
