import { App as AntApp, Button, Space } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, maintenanceCategoryLabels } from '../../lib/format'
import type { Apartment, MaintenanceRequest } from '../../types'

export function MaintenancePage() {
  const { message } = AntApp.useApp()
  const apartments = useLookup<Apartment>('/apartments')

  const change = async (record: MaintenanceRequest, status: string, reload: () => void) => {
    try {
      if (status === 'COMPLETED') {
        await api.patch(`/maintenance/${record.id}/complete`, { resolutionNote: 'Đã hoàn thành xử lý' })
      } else {
        await api.patch(`/maintenance/${record.id}/status`, { status })
      }
      message.success('Đã cập nhật yêu cầu')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<MaintenanceRequest>
      title="Bảo trì & sửa chữa"
      subtitle="Tiếp nhận và xử lý yêu cầu của cư dân"
      listUrl="/maintenance"
      createUrl="/maintenance"
      fields={[
        { name: 'title', label: 'Tiêu đề', required: true, fullWidth: true },
        { name: 'category', label: 'Loại sự cố', type: 'select', required: true, options: [
          { label: 'Điện', value: 'ELECTRICAL' },
          { label: 'Nước', value: 'PLUMBING' },
          { label: 'Thang máy', value: 'ELEVATOR' },
          { label: 'Điều hòa', value: 'AIR_CONDITIONING' },
          { label: 'Kết cấu', value: 'STRUCTURE' },
          { label: 'Khác', value: 'OTHER' },
        ] },
        { name: 'apartmentId', label: 'Căn hộ', type: 'select', options: apartments.map((a) => ({ label: a.apartmentCode, value: a.id })) },
        { name: 'locationText', label: 'Vị trí', required: true, fullWidth: true },
        { name: 'description', label: 'Mô tả', type: 'textarea' },
      ]}
      columns={[
        { title: 'Tiêu đề', dataIndex: 'title', key: 'title' },
        { title: 'Loại', dataIndex: 'category', key: 'category', render: (v: string) => maintenanceCategoryLabels[v] ?? v },
        { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
        { title: 'Vị trí', dataIndex: 'locationText', key: 'locationText' },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
        { title: 'Tạo lúc', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => dateTime(v) },
      ]}
      extraActions={(record, reload) => (
        <Space size={4}>
          {record.status === 'PENDING' ? (
            <Button size="small" type="link" onClick={() => change(record, 'IN_PROGRESS', reload)}>Nhận</Button>
          ) : null}
          {record.status === 'IN_PROGRESS' ? (
            <Button size="small" type="link" onClick={() => change(record, 'COMPLETED', reload)}>Xong</Button>
          ) : null}
          {record.status !== 'COMPLETED' && record.status !== 'CANCELLED' ? (
            <Button size="small" type="link" danger onClick={() => change(record, 'CANCELLED', reload)}>Hủy</Button>
          ) : null}
        </Space>
      )}
    />
  )
}
