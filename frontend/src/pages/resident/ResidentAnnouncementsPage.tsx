import { App as AntApp, Button, Tag } from 'antd'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { SkeletonList } from '../../components/Skeletons'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime } from '../../lib/format'
import type { Announcement, UserNotification } from '../../types'

export function ResidentAnnouncementsPage() {
  const { message } = AntApp.useApp()
  const { data: announcements, loading, reload } = useFetch<Announcement[]>('/resident/announcements')
  const { data: notifications, loading: notificationsLoading, reload: reloadNotifications } =
    useFetch<UserNotification[]>('/resident/notifications')

  const markRead = async (record: Announcement) => {
    try {
      await api.post(`/resident/announcements/${record.id}/read`)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const markNotificationRead = async (record: UserNotification) => {
    try {
      await api.patch(`/resident/notifications/${record.id}/read`)
      reloadNotifications()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const markAllNotificationsRead = async () => {
    try {
      await api.post('/resident/notifications/read-all')
      reloadNotifications()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const unreadPersonal = (notifications ?? []).filter((item) => !item.readAt).length

  return (
    <div>
      <PageHeader
        title="Thông báo"
        subtitle="Thông báo cá nhân và thông báo từ ban quản lý"
        actions={
          unreadPersonal ? (
            <Button onClick={markAllNotificationsRead}>Đánh dấu tất cả đã đọc</Button>
          ) : undefined
        }
      />

      {notificationsLoading && !notifications ? (
        <Panel><SkeletonList rows={3} showIcon={false} /></Panel>
      ) : (notifications ?? []).length ? (
        <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
          <div className="bm-notification-section-title">Thông báo cá nhân</div>
          {(notifications ?? []).map((item) => (
            <Panel
              key={item.id}
              title={
                <span>
                  {!item.readAt ? <Tag color="warning">Mới</Tag> : null}
                  {item.title}
                </span>
              }
              subtitle={dateTime(item.createdAt)}
              extra={
                !item.readAt ? (
                  <Button size="small" type="link" onClick={() => markNotificationRead(item)}>
                    Đánh dấu đã đọc
                  </Button>
                ) : (
                  <Tag color="default">Đã đọc</Tag>
                )
              }
            >
              <div style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{item.content}</div>
            </Panel>
          ))}
        </div>
      ) : null}

      <div className="bm-notification-section-title">Thông báo ban quản lý</div>
      <div style={{ display: 'grid', gap: 12 }}>
        {loading && !announcements ? (
          <Panel><SkeletonList rows={4} showIcon={false} /></Panel>
        ) : (
          <>
            {(announcements ?? []).map((item) => (
              <Panel
                key={item.id}
                title={<span>{item.isImportant ? <Tag color="red">Quan trọng</Tag> : null} {item.title}</span>}
                subtitle={dateTime(item.publishedAt)}
                extra={!item.isRead ? <Button size="small" type="link" onClick={() => markRead(item)}>Đánh dấu đã đọc</Button> : <Tag color="default">Đã đọc</Tag>}
              >
                <div style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{item.content}</div>
              </Panel>
            ))}
            {!announcements?.length ? <Panel><div className="bm-muted">Chưa có thông báo nào.</div></Panel> : null}
          </>
        )}
      </div>
    </div>
  )
}
