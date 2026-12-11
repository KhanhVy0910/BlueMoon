import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import type { AccessCard } from '../../types'

export function AccessCardsPage() {
  return (
    <EntityPage<AccessCard>
      title="Thẻ"
      subtitle="Quản lý kho thẻ thang máy và gửi xe"
      listUrl="/access-cards"
      createUrl="/access-cards"
      updateUrl={(id) => `/access-cards/${id}`}
      fields={[
        { name: 'cardCode', label: 'Mã thẻ', required: true },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Sẵn sàng', value: 'AVAILABLE' },
          { label: 'Đang sử dụng', value: 'ACTIVE' },
          { label: 'Tạm khóa', value: 'BLOCKED' },
          { label: 'Báo mất', value: 'LOST' },
          { label: 'Ngừng dùng', value: 'RETIRED' },
        ] },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      initialValues={(r) => ({ cardCode: r.cardCode, status: r.status, note: r.note })}
      columns={[
        { title: 'Mã thẻ', dataIndex: 'cardCode', key: 'cardCode' },
        { title: 'Người dùng hiện tại', dataIndex: 'currentResidentName', key: 'currentResidentName' },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
    />
  )
}
