import { App as AntApp, Button } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage } from '../../lib/api'
import { money } from '../../lib/format'
import type { Building } from '../../types'

export function BuildingsPage() {
  const { message } = AntApp.useApp()

  const toggleStatus = async (record: Building, reload: () => void) => {
    try {
      await api.patch(`/buildings/${record.id}/status`, { status: record.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' })
      message.success('Đã cập nhật trạng thái')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<Building>
      title="Tòa nhà"
      subtitle="Quản lý các tòa nhà trong khu chung cư"
      listUrl="/buildings"
      createUrl="/buildings"
      updateUrl={(id) => `/buildings/${id}`}
      fields={[
        { name: 'code', label: 'Mã tòa nhà', required: true },
        { name: 'name', label: 'Tên tòa nhà', required: true },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Đang hoạt động', value: 'ACTIVE' },
          { label: 'Ngừng hoạt động', value: 'INACTIVE' },
        ] },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      initialValues={(r) => ({ code: r.code, name: r.name, status: r.status, note: r.note })}
      columns={[
        { title: 'Mã', dataIndex: 'code', key: 'code' },
        { title: 'Tên', dataIndex: 'name', key: 'name' },
        { title: 'Số tầng', dataIndex: 'floorCount', key: 'floorCount' },
        { title: 'Căn hộ', dataIndex: 'apartmentCount', key: 'apartmentCount' },
        { title: 'Đang sử dụng', dataIndex: 'occupied', key: 'occupied' },
        { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={(record, reload) => (
        <Button size="small" type="link" onClick={() => toggleStatus(record, reload)}>
          {record.status === 'ACTIVE' ? 'Ngưng' : 'Kích hoạt'}
        </Button>
      )}
    />
  )
}
