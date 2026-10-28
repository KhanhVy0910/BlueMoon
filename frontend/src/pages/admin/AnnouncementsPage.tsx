import { useMemo, useState } from 'react'
import {
  App as AntApp,
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  Progress,
  Select,
  Space,
  Tag,
} from 'antd'
import { EditOutlined, EyeOutlined, PlusOutlined, SendOutlined, StopOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import {
  announcementCategoryLabels,
  dateTime,
  priorityColors,
  priorityLabels,
} from '../../lib/format'
import type { Announcement } from '../../types'

export function AnnouncementsPage() {
  const { user } = useAuth()
  const { buildings } = useUi()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Announcement[]>('/announcements')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [priority, setPriority] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [viewing, setViewing] = useState<Announcement | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const targetType = Form.useWatch('targetType', form)
  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!category || item.category === category) &&
          (!status || item.status === status) &&
          (!priority || item.priority === priority) &&
          (!search || item.title.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, category, status, priority, search],
  )

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({
      category: 'GENERAL',
      priority: 'NORMAL',
      targetType: 'ALL',
      status: 'DRAFT',
      publishedAt: dayjs(),
    })
    setDrawerOpen(true)
  }

  const openEdit = (record: Announcement) => {
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({
      ...record,
      publishedAt: record.publishedAt ? dayjs(record.publishedAt) : dayjs(),
      endsAt: record.endsAt ? dayjs(record.endsAt) : undefined,
    })
    setDrawerOpen(true)
  }

  const save = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const payload = {
        ...values,
        publishedAt: values.publishedAt ? values.publishedAt.format('YYYY-MM-DDTHH:mm:ss') : null,
        endsAt: values.endsAt ? values.endsAt.format('YYYY-MM-DDTHH:mm:ss') : null,
      }
      if (editing) {
        await api.put(`/announcements/${editing.id}`, payload)
        message.success('Cập nhật thông báo thành công')
      } else {
        await api.post('/announcements', payload)
        message.success('Tạo thông báo thành công')
      }
      setDrawerOpen(false)
      setEditing(null)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const publish = async (record: Announcement) => {
    try {
      await api.patch(`/announcements/${record.id}/publish`)
      message.success('Đã đăng thông báo')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const end = async (record: Announcement) => {
    try {
      await api.patch(`/announcements/${record.id}/end`)
      message.success('Đã kết thúc thông báo')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <>
      <PageHeader
        title="Thông báo"
        subtitle="Soạn thảo, lên lịch và gửi thông báo tới đúng nhóm cư dân."
        actions={
          canWrite ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Tạo thông báo
            </Button>
          ) : null
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm tiêu đề thông báo"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            allowClear
            placeholder="Loại thông báo"
            style={{ width: 150 }}
            value={category}
            onChange={setCategory}
            options={Object.entries(announcementCategoryLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 145 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Bản nháp', value: 'DRAFT' },
              { label: 'Đã lên lịch', value: 'SCHEDULED' },
              { label: 'Đã đăng', value: 'PUBLISHED' },
              { label: 'Đã kết thúc', value: 'ENDED' },
            ]}
          />
          <Select
            allowClear
            placeholder="Ưu tiên"
            style={{ width: 140 }}
            value={priority}
            onChange={setPriority}
            options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} thông báo</span>
        </div>

        <DataTable<Announcement>
          columns={[
            { title: 'Tiêu đề', dataIndex: 'title', width: 280, render: (value) => <span className="bm-link">{value}</span> },
            {
              title: 'Loại',
              dataIndex: 'category',
              width: 120,
              render: (value) => announcementCategoryLabels[value] ?? value,
            },
            {
              title: 'Nhóm nhận',
              dataIndex: 'targetType',
              width: 140,
              render: (value, record) => (value === 'ALL' ? 'Toàn chung cư' : `Tòa ${record.targetValue}`),
            },
            { title: 'Người tạo', dataIndex: 'createdBy', width: 150 },
            { title: 'Ngày đăng', dataIndex: 'publishedAt', width: 155, render: (value) => dateTime(value) },
            {
              title: 'Ưu tiên',
              dataIndex: 'priority',
              width: 110,
              render: (value) => <Tag color={priorityColors[value]}>{priorityLabels[value] ?? value}</Tag>,
            },
            { title: 'Trạng thái', dataIndex: 'status', width: 125, render: (value) => <StatusTag status={value} /> },
            {
              title: 'Đã xem',
              dataIndex: 'readCount',
              width: 100,
              align: 'center',
              render: (value, record) => `${value}/${record.totalRecipients}`,
            },
            {
              title: 'Thao tác',
              key: 'actions',
              width: 150,
              align: 'center',
              render: (_: unknown, record: Announcement) => (
                <Space size={2}>
                  <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setViewing(record)} />
                  {canWrite ? (
                    <>
                      <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
                      {record.status === 'DRAFT' || record.status === 'SCHEDULED' ? (
                        <Button type="text" size="small" icon={<SendOutlined />} onClick={() => publish(record)} />
                      ) : record.status === 'PUBLISHED' ? (
                        <Button type="text" size="small" danger icon={<StopOutlined />} onClick={() => end(record)} />
                      ) : null}
                    </>
                  ) : null}
                </Space>
              ),
            },
          ]}
          data={filtered}
          loading={loading}
          emptyText="Chưa có thông báo nào"
        />
      </Panel>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        size={640}
        title={editing ? 'Cập nhật thông báo' : 'Tạo thông báo'}
        destroyOnHidden
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setDrawerOpen(false)}>Hủy</Button>
            <Button type="primary" loading={saving} onClick={save}>
              Lưu thông báo
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề thông báo' }]}>
            <Input placeholder="Ví dụ: Bảo trì thang máy tòa B" />
          </Form.Item>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
            <Form.Item name="category" label="Phân loại" rules={[{ required: true, message: 'Chọn phân loại' }]}>
              <Select options={Object.entries(announcementCategoryLabels).map(([value, label]) => ({ value, label }))} />
            </Form.Item>
            <Form.Item name="priority" label="Mức độ ưu tiên" rules={[{ required: true, message: 'Chọn mức ưu tiên' }]}>
              <Select options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))} />
            </Form.Item>
            <Form.Item name="targetType" label="Phạm vi nhận" rules={[{ required: true, message: 'Chọn phạm vi' }]}>
              <Select
                options={[
                  { label: 'Toàn chung cư', value: 'ALL' },
                  { label: 'Một tòa nhà', value: 'BUILDING' },
                ]}
              />
            </Form.Item>
            {targetType === 'BUILDING' ? (
              <Form.Item name="targetValue" label="Tòa nhà" rules={[{ required: true, message: 'Chọn tòa nhà' }]}>
                <Select options={buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.code }))} />
              </Form.Item>
            ) : (
              <div />
            )}
            <Form.Item name="status" label="Trạng thái" rules={[{ required: true, message: 'Chọn trạng thái' }]}>
              <Select
                options={[
                  { label: 'Bản nháp', value: 'DRAFT' },
                  { label: 'Đăng ngay', value: 'PUBLISHED' },
                  { label: 'Lên lịch', value: 'SCHEDULED' },
                ]}
              />
            </Form.Item>
            <Form.Item name="publishedAt" label="Thời điểm đăng">
              <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
            </Form.Item>
            <Form.Item name="endsAt" label="Thời điểm kết thúc">
              <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
            </Form.Item>
            <Form.Item name="attachmentName" label="Tệp đính kèm (tên minh họa)">
              <Input placeholder="Vi.pdf" />
            </Form.Item>
          </div>
          <Form.Item name="content" label="Nội dung" rules={[{ required: true, message: 'Nhập nội dung thông báo' }]}>
            <Input.TextArea rows={7} placeholder="Nội dung chi tiết gửi tới cư dân..." />
          </Form.Item>
          <div className="bm-note">
            Thông báo đã gửi không nên bị chỉnh sửa âm thầm. Hệ thống lưu người tạo, thời điểm đăng và lịch sử thao tác.
          </div>
        </Form>
      </Drawer>

      <Drawer open={!!viewing} onClose={() => setViewing(null)} size={560} title={viewing?.title}>
        {viewing ? (
          <div className="bm-stack">
            <div className="bm-inline" style={{ gap: 6 }}>
              <Tag color={priorityColors[viewing.priority]}>{priorityLabels[viewing.priority]}</Tag>
              <StatusTag status={viewing.status} />
              <Tag>{announcementCategoryLabels[viewing.category] ?? viewing.category}</Tag>
            </div>
            <div className="bm-small bm-muted">
              {viewing.targetType === 'ALL' ? 'Toàn chung cư' : `Tòa ${viewing.targetValue}`} · {viewing.createdBy} ·{' '}
              {dateTime(viewing.publishedAt)}
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>{viewing.content}</div>
            <div>
              <div className="bm-inline" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                <span className="bm-small bm-muted">Tỷ lệ đã xem</span>
                <span className="bm-small">
                  {viewing.readCount}/{viewing.totalRecipients}
                </span>
              </div>
              <Progress
                percent={viewing.totalRecipients ? Math.round((viewing.readCount / viewing.totalRecipients) * 100) : 0}
                strokeColor="#F46B35"
              />
            </div>
            {viewing.attachmentName ? (
              <div className="bm-note">Tệp đính kèm: {viewing.attachmentName}</div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </>
  )
}
