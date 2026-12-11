import { App as AntApp, Button } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage } from '../../lib/api'
import { audienceLabels, dateTime } from '../../lib/format'
import type { Announcement } from '../../types'

export function AnnouncementsPage() {
  const { message } = AntApp.useApp()

  const publish = async (record: Announcement, reload: () => void) => {
    try {
      await api.patch(`/announcements/${record.id}/publish`)
      message.success('Đã phát hành thông báo')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<Announcement>
      title="Thông báo"
      subtitle="Soạn thảo và phát hành thông báo tới cư dân"
      listUrl="/announcements"
      createUrl="/announcements"
      updateUrl={(id) => `/announcements/${id}`}
      fields={[
        { name: 'title', label: 'Tiêu đề', required: true, fullWidth: true },
        { name: 'content', label: 'Nội dung', type: 'textarea', required: true },
        { name: 'isImportant', label: 'Quan trọng', type: 'switch' },
        { name: 'audience', label: 'Đối tượng nhận', type: 'select', options: [
          { label: 'Tất cả', value: 'ALL' },
          { label: 'Cư dân', value: 'RESIDENTS' },
          { label: 'Theo tòa nhà', value: 'BUILDING' },
          { label: 'Tùy chọn (ID người dùng)', value: 'CUSTOM' },
        ] },
        { name: 'targetValue', label: 'Mã tòa nhà / danh sách ID', fullWidth: true },
      ]}
      initialValues={(r) => ({ title: r.title, content: r.content, isImportant: r.isImportant, audience: r.audience, targetValue: r.targetValue })}
      columns={[
        { title: 'Tiêu đề', dataIndex: 'title', key: 'title' },
        { title: 'Đối tượng', dataIndex: 'audience', key: 'audience', render: (v: string) => audienceLabels[v] ?? v },
        { title: 'Người nhận', dataIndex: 'recipientCount', key: 'recipientCount' },
        { title: 'Đã đọc', dataIndex: 'readCount', key: 'readCount' },
        { title: 'Phát hành', dataIndex: 'publishedAt', key: 'publishedAt', render: (v: string) => dateTime(v) },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={(record, reload) =>
        record.status === 'DRAFT' ? (
          <Button size="small" type="link" onClick={() => publish(record, reload)}>Phát hành</Button>
        ) : null
      }
    />
  )
}
