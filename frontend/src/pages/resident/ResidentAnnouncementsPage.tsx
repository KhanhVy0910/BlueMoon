import { useMemo, useState } from 'react'
import { App as AntApp, Button, Modal, Select, Tag } from 'antd'
import { BellOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import {
  announcementCategoryLabels,
  dateTime,
  priorityColors,
  priorityLabels,
} from '../../lib/format'
import type { Announcement } from '../../types'

export function ResidentAnnouncementsPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Announcement[]>('/resident/announcements')
  const [category, setCategory] = useState<string | undefined>()
  const [priority, setPriority] = useState<string | undefined>()
  const [viewing, setViewing] = useState<Announcement | null>(null)

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!category || item.category === category) &&
          (!priority || item.priority === priority),
      ),
    [data, category, priority],
  )

  const open = async (item: Announcement) => {
    setViewing(item)
    if (!item.read) {
      try {
        await api.post(`/resident/announcements/${item.id}/read`)
        setViewing({ ...item, read: true })
        reload()
      } catch (error) {
        message.error(errorMessage(error))
      }
    }
  }

  return (
    <>
      <PageHeader title="Thông báo" subtitle="Thông báo từ ban quản lý dành cho cư dân Blue Moon." />

      <Panel>
        <div className="bm-toolbar">
          <Select
            allowClear
            placeholder="Loại thông báo"
            style={{ width: 170 }}
            value={category}
            onChange={setCategory}
            options={Object.entries(announcementCategoryLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            allowClear
            placeholder="Mức ưu tiên"
            style={{ width: 160 }}
            value={priority}
            onChange={setPriority}
            options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">
            {filtered.length} thông báo · {(data ?? []).filter((item) => !item.read).length} chưa đọc
          </span>
        </div>

        <div className="bm-grid bm-grid-2">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className="bm-panel"
              onClick={() => open(item)}
              style={{
                textAlign: 'left',
                padding: 15,
                cursor: 'pointer',
                fontFamily: 'inherit',
                background: item.read ? '#fff' : '#FFFBF8',
                borderColor: item.read ? undefined : '#F7D6C5',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      flex: '0 0 auto',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: item.read ? '#F2F4F7' : '#FFF0E9',
                      color: item.read ? '#8A919E' : '#F46B35',
                    }}
                  >
                    <BellOutlined />
                  </span>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 650, lineHeight: 1.4 }}>{item.title}</div>
                    <div className="bm-small bm-muted" style={{ marginTop: 4 }}>
                      {announcementCategoryLabels[item.category] ?? item.category} · {dateTime(item.publishedAt)}
                    </div>
                  </div>
                </div>
                {!item.read ? <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F46B35', marginTop: 4 }} /> : null}
              </div>
              <div
                className="bm-small"
                style={{ marginTop: 10, color: '#697180', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
              >
                {item.content}
              </div>
              <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Tag color={priorityColors[item.priority]} style={{ marginInlineEnd: 0 }}>
                  {priorityLabels[item.priority]}
                </Tag>
                <span className="bm-small" style={{ color: '#F46B35', fontWeight: 600 }}>
                  {item.read ? 'Xem lại' : 'Đọc thông báo'}
                </span>
              </div>
            </button>
          ))}
        </div>
        {!filtered.length && !loading ? (
          <div className="bm-muted bm-small" style={{ padding: 30, textAlign: 'center' }}>
            Không có thông báo phù hợp.
          </div>
        ) : null}
      </Panel>

      <Modal
        open={!!viewing}
        title={viewing?.title}
        onCancel={() => setViewing(null)}
        footer={
          <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => setViewing(null)}>
            Đã đọc
          </Button>
        }
        width={620}
      >
        {viewing ? (
          <div className="bm-stack">
            <div className="bm-inline" style={{ gap: 6 }}>
              <Tag color={priorityColors[viewing.priority]}>{priorityLabels[viewing.priority]}</Tag>
              <Tag>{announcementCategoryLabels[viewing.category] ?? viewing.category}</Tag>
              {viewing.read ? <Tag color="green">Đã đọc</Tag> : <Tag color="orange">Chưa đọc</Tag>}
            </div>
            <div className="bm-small bm-muted">
              {viewing.targetType === 'ALL' ? 'Toàn chung cư' : `Tòa ${viewing.targetValue}`} · Đăng lúc{' '}
              {dateTime(viewing.publishedAt)}
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>{viewing.content}</div>
            {viewing.attachmentName ? <div className="bm-note">Tệp đính kèm: {viewing.attachmentName}</div> : null}
          </div>
        ) : null}
      </Modal>
    </>
  )
}
