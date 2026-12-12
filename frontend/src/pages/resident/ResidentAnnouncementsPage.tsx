import { App as AntApp, Button, Tag } from 'antd'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { SkeletonList } from '../../components/Skeletons'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime } from '../../lib/format'
import type { Announcement } from '../../types'

export function ResidentAnnouncementsPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Announcement[]>('/resident/announcements')

  const markRead = async (record: Announcement) => {
    try {
      await api.post(`/resident/announcements/${record.id}/read`)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader title="Thông báo" subtitle="Thông báo dành cho bạn từ ban quản lý" />
      <div style={{ display: 'grid', gap: 12 }}>
        {loading && !data ? (
          <Panel><SkeletonList rows={4} showIcon={false} /></Panel>
        ) : (
          <>
            {(data ?? []).map((item) => (
              <Panel
                key={item.id}
                title={<span>{item.isImportant ? <Tag color="red">Quan trọng</Tag> : null} {item.title}</span>}
                subtitle={dateTime(item.publishedAt)}
                extra={!item.isRead ? <Button size="small" type="link" onClick={() => markRead(item)}>Đánh dấu đã đọc</Button> : <Tag color="default">Đã đọc</Tag>}
              >
                <div style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{item.content}</div>
              </Panel>
            ))}
            {!data?.length ? <Panel><div className="bm-muted">Chưa có thông báo nào.</div></Panel> : null}
          </>
        )}
      </div>
    </div>
  )
}
