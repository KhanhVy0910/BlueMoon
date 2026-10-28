import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  App as AntApp,
  Button,
  Calendar,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Segmented,
  Select,
  Space,
  Tag,
} from 'antd'
import { CheckCircleOutlined, PlusOutlined, ScheduleOutlined, UserOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, money, priorityColors, priorityLabels } from '../../lib/format'
import type { Facility, MaintenanceSchedule } from '../../types'

type ViewMode = 'list' | 'calendar' | 'mine'

export function MaintenancePage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings } = useUi()
  const { message } = AntApp.useApp()
  const [params] = useSearchParams()
  const { data, loading, reload } = useFetch<MaintenanceSchedule[]>('/maintenance')
  const { data: facilities } = useFetch<Facility[]>('/facilities')
  const { data: technicians } = useFetch<{ id: number; name: string }[]>('/operations/technicians')
  const [view, setView] = useState<ViewMode>('list')
  const [status, setStatus] = useState<string | undefined>()
  const [assignedTo, setAssignedTo] = useState<string | undefined>()
  const [createOpen, setCreateOpen] = useState(false)
  const [completing, setCompleting] = useState<MaintenanceSchedule | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const isManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'
  const canWrite = user && ['ADMIN', 'MANAGER', 'TECHNICIAN'].includes(user.role)

  useEffect(() => {
    const value = params.get('view')
    if (value === 'completed') {
      setStatus('COMPLETED')
      setView('list')
    }
  }, [params])

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!buildingId ||
            (facilities ?? []).some(
              (facility) => facility.code === item.facilityCode && facility.buildingId === buildingId,
            )) &&
          (!status || item.status === status) &&
          (!assignedTo || item.assignedTo === assignedTo) &&
          (view !== 'mine' || item.assignedTo === user?.fullName),
      ),
    [data, buildingId, facilities, status, assignedTo, view, user],
  )

  const eventsByDate = useMemo(() => {
    const map: Record<string, MaintenanceSchedule[]> = {}
    filtered.forEach((item) => {
      const key = dayjs(item.scheduledAt).format('YYYY-MM-DD')
      map[key] = [...(map[key] ?? []), item]
    })
    return map
  }, [filtered])

  const createSchedule = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/maintenance', {
        ...values,
        scheduledAt: values.scheduledAt.format('YYYY-MM-DDTHH:mm:ss'),
        status: 'SCHEDULED',
      })
      message.success('Tạo lịch bảo trì thành công')
      setCreateOpen(false)
      form.resetFields()
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Lịch bảo trì"
        subtitle="Lập kế hoạch kiểm tra định kỳ, phân công kỹ thuật và ghi nhận kết quả bảo trì."
        actions={
          <>
            {canWrite ? (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  form.resetFields()
                  form.setFieldsValue({ priority: 'NORMAL', scheduledAt: dayjs().add(1, 'day').hour(9).minute(0) })
                  setCreateOpen(true)
                }}
              >
                Tạo lịch bảo trì
              </Button>
            ) : null}
            <Button
              icon={<UserOutlined />}
              type={view === 'mine' ? 'primary' : 'default'}
              onClick={() => setView(view === 'mine' ? 'list' : 'mine')}
            >
              Việc của tôi
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Segmented
            value={view}
            onChange={(value) => setView(value as ViewMode)}
            options={[
              { label: 'Danh sách', value: 'list' },
              { label: 'Lịch tháng', value: 'calendar' },
              { label: 'Được giao cho tôi', value: 'mine' },
            ]}
          />
          <Select
            style={{ width: 160 }}
            value={buildingId ?? 'ALL'}
            onChange={(value) => setBuildingId(value === 'ALL' ? null : Number(value))}
            options={[
              { label: 'Tất cả tòa nhà', value: 'ALL' },
              ...buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
            ]}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 150 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đã lên lịch', value: 'SCHEDULED' },
              { label: 'Đã hoàn thành', value: 'COMPLETED' },
              { label: 'Quá hạn', value: 'OVERDUE' },
            ]}
          />
          <Select
            allowClear
            placeholder="Phụ trách"
            style={{ width: 180 }}
            value={assignedTo}
            onChange={setAssignedTo}
            options={(technicians ?? []).map((item) => ({ label: item.name, value: item.name }))}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} công việc</span>
        </div>

        {view === 'calendar' ? (
          <Calendar
            cellRender={(current, info) => {
              if (info.type !== 'date') return info.originNode
              const events = eventsByDate[current.format('YYYY-MM-DD')] ?? []
              return (
                <div>
                  {events.slice(0, 3).map((event) => (
                    <div
                      key={event.id}
                      className="bm-calendar-event"
                      style={{
                        background:
                          event.status === 'COMPLETED'
                            ? '#E8F7F1'
                            : event.status === 'OVERDUE'
                              ? '#FDEDED'
                              : '#FFF0E9',
                        color:
                          event.status === 'COMPLETED'
                            ? '#0E7A4A'
                            : event.status === 'OVERDUE'
                              ? '#B63A3A'
                              : '#C44B1D',
                      }}
                      title={`${event.title} · ${event.assignedTo ?? 'Chưa giao'}`}
                      onClick={() => setCompleting(event)}
                    >
                      {event.title}
                    </div>
                  ))}
                  {events.length > 3 ? <div className="bm-small bm-muted">+{events.length - 3}</div> : null}
                </div>
              )
            }}
          />
        ) : (
          <DataTable<MaintenanceSchedule>
            columns={[
              { title: 'Mã thiết bị', dataIndex: 'facilityCode', width: 120 },
              { title: 'Thiết bị', dataIndex: 'facilityName', width: 190, ellipsis: true },
              { title: 'Công việc', dataIndex: 'title', width: 250, ellipsis: true },
              {
                title: 'Thời gian',
                dataIndex: 'scheduledAt',
                width: 150,
                render: (value, record) => {
                  const overdue = record.status === 'SCHEDULED' && dayjs(value).isBefore(dayjs())
                  return <span style={{ color: overdue ? '#E45151' : undefined }}>{dateTime(value)}</span>
                },
              },
              { title: 'Phụ trách', dataIndex: 'assignedTo', width: 150, render: (value) => value || <span className="bm-muted">Chưa giao</span> },
              {
                title: 'Ưu tiên',
                dataIndex: 'priority',
                width: 110,
                render: (value) => <Tag color={priorityColors[value]}>{priorityLabels[value] ?? value}</Tag>,
              },
              { title: 'Chi phí', dataIndex: 'cost', width: 120, align: 'right', render: (value) => money(value) },
              { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
              ...(canWrite
                ? [
                    {
                      title: 'Thao tác',
                      key: 'actions',
                      width: 110,
                      align: 'center' as const,
                      render: (_: unknown, record: MaintenanceSchedule) =>
                        record.status !== 'COMPLETED' ? (
                          <Button
                            size="small"
                            type="primary"
                            icon={<CheckCircleOutlined />}
                            onClick={() => setCompleting(record)}
                          >
                            Hoàn thành
                          </Button>
                        ) : (
                          <span className="bm-muted bm-small">Đã xong</span>
                        ),
                    },
                  ]
                : []),
            ]}
            data={filtered}
            loading={loading}
            emptyText="Chưa có công việc bảo trì"
          />
        )}
        <div className="bm-note" style={{ marginTop: 12 }}>
          <ScheduleOutlined /> Công việc quá hạn được đánh dấu đỏ, sắp đến hạn trong 7 ngày hiển thị màu cam. Khi hoàn
          thành, hệ thống cập nhật lần kiểm tra gần nhất và lịch bảo trì tiếp theo của thiết bị.
        </div>
      </Panel>

      <Modal
        open={createOpen}
        title="Tạo lịch bảo trì"
        width={540}
        okText="Tạo lịch"
        cancelText="Hủy"
        onCancel={() => setCreateOpen(false)}
        onOk={createSchedule}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="facilityId" label="Thiết bị" rules={[{ required: true, message: 'Chọn thiết bị' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={(facilities ?? []).map((item) => ({ label: `${item.code} · ${item.name}`, value: item.id }))}
            />
          </Form.Item>
          <Form.Item name="title" label="Nội dung công việc" rules={[{ required: true, message: 'Nhập nội dung' }]}>
            <Input placeholder="Kiểm tra định kỳ thang máy" />
          </Form.Item>
          <Form.Item name="scheduledAt" label="Thời gian thực hiện" rules={[{ required: true, message: 'Chọn thời gian' }]}>
            <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
          </Form.Item>
          <Form.Item name="assignedTo" label="Nhân viên phụ trách">
            <Select options={(technicians ?? []).map((item) => ({ label: item.name, value: item.name }))} allowClear />
          </Form.Item>
          <Form.Item name="priority" label="Mức ưu tiên">
            <Select options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
        </Form>
      </Modal>

      <CompleteModal
        record={completing}
        onClose={() => setCompleting(null)}
        onSaved={() => {
          setCompleting(null)
          reload()
        }}
        isManager={isManager}
        currentUser={user?.fullName}
      />
    </>
  )
}

function CompleteModal({
  record,
  onClose,
  onSaved,
  isManager,
  currentUser,
}: {
  record: MaintenanceSchedule | null
  onClose: () => void
  onSaved: () => void
  isManager: boolean
  currentUser?: string
}) {
  const { message } = AntApp.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (record) {
      form.resetFields()
      form.setFieldsValue({ cost: Number(record.cost) || 0 })
    }
  }, [record, form])

  const save = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.patch(`/maintenance/${record?.id}/complete`, {
        result: values.result,
        cost: values.cost,
        materials: values.materials,
      })
      message.success('Đã ghi nhận hoàn thành bảo trì')
      onSaved()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const editable = isManager || record?.assignedTo === currentUser
  return (
    <Modal
      open={!!record}
      title={record ? `Hoàn thành: ${record.title}` : ''}
      okText="Xác nhận hoàn thành"
      cancelText="Hủy"
      onCancel={onClose}
      onOk={save}
      confirmLoading={saving}
      okButtonProps={{ disabled: !editable }}
    >
      {record ? (
        <Form form={form} layout="vertical" requiredMark>
          <div className="bm-note" style={{ marginBottom: 12 }}>
            Thiết bị <strong>{record.facilityName}</strong> · Thời gian {dateTime(record.scheduledAt)} · Phụ trách{' '}
            {record.assignedTo || 'chưa giao'}
          </div>
          {!editable ? (
            <div className="bm-note danger" style={{ marginBottom: 12 }}>
              Công việc này không được giao cho bạn nên không thể cập nhật.
            </div>
          ) : null}
          <Form.Item name="result" label="Kết quả kiểm tra" rules={[{ required: true, message: 'Nhập kết quả' }]}>
            <Input.TextArea rows={4} placeholder="Tình trạng thiết bị, hạng mục đã xử lý..." />
          </Form.Item>
          <Form.Item name="cost" label="Chi phí (VND)">
            <InputNumber style={{ width: '100%' }} min={0} step={1000} />
          </Form.Item>
          <Form.Item name="materials" label="Vật tư sử dụng">
            <Input.TextArea rows={2} placeholder="Dầu bôi trơn, gioăng cao su..." />
          </Form.Item>
        </Form>
      ) : null}
    </Modal>
  )
}
