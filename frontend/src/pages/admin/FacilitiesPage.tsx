import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  App as AntApp,
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tabs,
  Tag,
} from 'antd'
import { DownloadOutlined, EditOutlined, EyeOutlined, PlusOutlined, ScheduleOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, dateTime, exportCsv, money, priorityColors, priorityLabels } from '../../lib/format'
import type { Facility, MaintenanceSchedule } from '../../types'

export function FacilitiesPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings } = useUi()
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Facility[]>('/facilities')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Facility | null>(null)
  const [detail, setDetail] = useState<Facility | null>(null)
  const [saving, setSaving] = useState(false)
  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!buildingId || item.buildingId === buildingId) &&
          (!status || item.status === status) &&
          (!search ||
            item.name.toLowerCase().includes(search.toLowerCase()) ||
            item.code.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, buildingId, status, search],
  )

  const fields: FieldDef[] = [
    { name: 'code', label: 'Mã tài sản', required: true, placeholder: 'ELV-A-01' },
    { name: 'name', label: 'Tên thiết bị', required: true, placeholder: 'Thang máy A' },
    {
      name: 'buildingId',
      label: 'Tòa nhà',
      type: 'select',
      required: true,
      options: buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
    },
    { name: 'location', label: 'Vị trí', placeholder: 'Sảnh tầng 1' },
    { name: 'manufacturer', label: 'Nhà sản xuất', placeholder: 'KONE' },
    { name: 'installedAt', label: 'Ngày lắp đặt', type: 'date' },
    { name: 'lastCheckAt', label: 'Kiểm tra gần nhất', type: 'date' },
    { name: 'nextMaintenanceAt', label: 'Bảo trì tiếp theo', type: 'date' },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      required: true,
      options: [
        { label: 'Đang hoạt động', value: 'ACTIVE' },
        { label: 'Cần kiểm tra', value: 'INSPECTION' },
        { label: 'Đang sửa chữa', value: 'MAINTENANCE' },
        { label: 'Ngừng sử dụng', value: 'INACTIVE' },
      ],
    },
  ]

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/facilities/${editing.id}`, values)
        message.success('Cập nhật tài sản thành công')
      } else {
        await api.post('/facilities', values)
        message.success('Thêm tài sản thành công')
      }
      setDrawerOpen(false)
      setEditing(null)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const exportData = () => {
    exportCsv(
      'danh-sach-tai-san.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã tài sản' },
        { key: 'name', label: 'Tên thiết bị' },
        { key: 'buildingCode', label: 'Tòa nhà' },
        { key: 'location', label: 'Vị trí' },
        { key: 'installedAt', label: 'Ngày lắp đặt' },
        { key: 'lastCheckAt', label: 'Kiểm tra gần nhất' },
        { key: 'nextMaintenanceAt', label: 'Bảo trì tiếp theo' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Tài sản và thiết bị"
        subtitle="Theo dõi vòng đời thiết bị chung, lịch kiểm tra và chi phí bảo trì."
        actions={
          <>
            {canWrite ? (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditing(null)
                  setDrawerOpen(true)
                }}
              >
                Thêm tài sản
              </Button>
            ) : null}
            <Button icon={<ScheduleOutlined />} onClick={() => navigate('/admin/maintenance')}>
              Lịch bảo trì
            </Button>
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất dữ liệu
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm mã hoặc tên thiết bị"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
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
            style={{ width: 155 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang hoạt động', value: 'ACTIVE' },
              { label: 'Cần kiểm tra', value: 'INSPECTION' },
              { label: 'Đang sửa chữa', value: 'MAINTENANCE' },
              { label: 'Ngừng sử dụng', value: 'INACTIVE' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} tài sản</span>
        </div>

        <DataTable<Facility>
          columns={[
            { title: 'Mã tài sản', dataIndex: 'code', width: 120, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Tên thiết bị', dataIndex: 'name', width: 200 },
            { title: 'Tòa', dataIndex: 'buildingCode', width: 70 },
            { title: 'Vị trí', dataIndex: 'location', width: 170 },
            { title: 'Ngày lắp đặt', dataIndex: 'installedAt', width: 125, render: (value) => date(value) },
            { title: 'Kiểm tra gần nhất', dataIndex: 'lastCheckAt', width: 145, render: (value) => date(value) },
            {
              title: 'Bảo trì tiếp theo',
              dataIndex: 'nextMaintenanceAt',
              width: 150,
              render: (value) => {
                const due = value && dayjs(value).isBefore(dayjs().add(7, 'day'))
                return <span style={{ color: due ? '#E45151' : undefined }}>{date(value)}</span>
              },
            },
            { title: 'Trạng thái', dataIndex: 'status', width: 135, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 100,
                    align: 'center' as const,
                    render: (_: unknown, record: Facility) => (
                      <Space size={2}>
                        <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setDetail(record)} />
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => {
                            setEditing(record)
                            setDrawerOpen(true)
                          }}
                        />
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
          data={filtered}
          loading={loading}
          onRow={(record) => ({ onClick: () => setDetail(record) })}
          emptyText="Chưa có tài sản"
        />
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật ${editing.name}` : 'Thêm tài sản'}
        fields={fields}
        initialValues={editing ? { ...editing } : { status: 'ACTIVE' }}
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
        width={540}
      />

      <FacilityDetail facility={detail} canWrite={canWrite} onClose={() => setDetail(null)} onChanged={reload} />
    </>
  )
}

function FacilityDetail({
  facility,
  canWrite,
  onClose,
  onChanged,
}: {
  facility: Facility | null
  canWrite: boolean | undefined
  onClose: () => void
  onChanged: () => void
}) {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Facility>(facility ? `/facilities/${facility.id}` : null)
  const { data: technicians } = useFetch<{ id: number; name: string }[]>('/operations/technicians')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const createSchedule = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/maintenance', {
        facilityId: facility?.id,
        title: values.title,
        scheduledAt: values.scheduledAt.format('YYYY-MM-DDTHH:mm:ss'),
        assignedTo: values.assignedTo,
        priority: values.priority,
        status: 'SCHEDULED',
      })
      message.success('Đã tạo lịch bảo trì')
      setOpen(false)
      form.resetFields()
      reload()
      onChanged()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer open={!!facility} onClose={onClose} size={820} title={data ? `${data.code} · ${data.name}` : 'Chi tiết tài sản'}>
      {data ? (
        <Tabs
          items={[
            {
              key: 'info',
              label: 'Thông tin thiết bị',
              children: (
                <div className="bm-stack">
                  <div className="bm-detail-hero">
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 700 }}>{data.name}</div>
                      <div className="bm-small bm-muted">
                        {data.location} · Tòa {data.buildingCode} · {data.manufacturer}
                      </div>
                    </div>
                    <StatusTag status={data.status} />
                  </div>
                  <div className="bm-meta-grid" style={{ padding: 0 }}>
                    <div className="bm-meta-item">
                      <span>Mã tài sản</span>
                      <strong>{data.code}</strong>
                    </div>
                    <div className="bm-meta-item">
                      <span>Vị trí</span>
                      <strong>{data.location || '-'}</strong>
                    </div>
                    <div className="bm-meta-item">
                      <span>Nhà sản xuất</span>
                      <strong>{data.manufacturer || '-'}</strong>
                    </div>
                    <div className="bm-meta-item">
                      <span>Ngày lắp đặt</span>
                      <strong>{date(data.installedAt)}</strong>
                    </div>
                    <div className="bm-meta-item">
                      <span>Kiểm tra gần nhất</span>
                      <strong>{date(data.lastCheckAt)}</strong>
                    </div>
                    <div className="bm-meta-item">
                      <span>Bảo trì tiếp theo</span>
                      <strong>{date(data.nextMaintenanceAt)}</strong>
                    </div>
                  </div>
                </div>
              ),
            },
            {
              key: 'schedule',
              label: `Lịch bảo trì (${data.scheduleList?.length ?? 0})`,
              children: (
                <Panel
                  title="Lịch bảo trì"
                  subtitle={`${data.scheduleList?.length ?? 0} công việc`}
                  extra={
                    canWrite ? (
                      <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
                        Tạo lịch
                      </Button>
                    ) : null
                  }
                  noPadding
                >
                  <DataTable<MaintenanceSchedule>
                    columns={[
                      { title: 'Công việc', dataIndex: 'title', width: 240 },
                      { title: 'Thời gian', dataIndex: 'scheduledAt', width: 150, render: (value) => dateTime(value) },
                      { title: 'Phụ trách', dataIndex: 'assignedTo', width: 150 },
                      {
                        title: 'Ưu tiên',
                        dataIndex: 'priority',
                        width: 110,
                        render: (value) => <Tag color={priorityColors[value]}>{priorityLabels[value] ?? value}</Tag>,
                      },
                      { title: 'Chi phí', dataIndex: 'cost', width: 120, align: 'right', render: (value) => money(value) },
                      { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
                    ]}
                    data={data.scheduleList ?? []}
                    loading={loading}
                    pagination={false}
                  />
                </Panel>
              ),
            },
            {
              key: 'history',
              label: 'Lịch sử sửa chữa',
              children: (
                <Panel title="Lịch sử sửa chữa" subtitle="Các lần kiểm tra, bảo trì đã hoàn thành" noPadding>
                  <DataTable<MaintenanceSchedule>
                    columns={[
                      { title: 'Công việc', dataIndex: 'title', width: 230 },
                      { title: 'Hoàn thành lúc', dataIndex: 'completedAt', width: 150, render: (value) => dateTime(value) },
                      { title: 'Phụ trách', dataIndex: 'assignedTo', width: 140 },
                      { title: 'Kết quả', dataIndex: 'result', ellipsis: true },
                      { title: 'Chi phí', dataIndex: 'cost', width: 120, align: 'right', render: (value) => money(value) },
                    ]}
                    data={(data.scheduleList ?? []).filter((item) => item.status === 'COMPLETED')}
                    loading={loading}
                    pagination={false}
                    emptyText="Chưa có lịch sử sửa chữa"
                  />
                </Panel>
              ),
            },
            {
              key: 'cost',
              label: 'Chi phí',
              children: (
                <Panel title="Tổng hợp chi phí" subtitle="Chi phí bảo trì theo từng công việc">
                  <div className="bm-stack">
                    <div className="bm-note">
                      <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
                        <span>Tổng chi phí bảo trì</span>
                        <strong style={{ fontSize: 20 }}>{money(data.costTotal)}</strong>
                      </div>
                    </div>
                    <DataTable<MaintenanceSchedule>
                      columns={[
                        { title: 'Công việc', dataIndex: 'title', width: 260 },
                        { title: 'Thời gian', dataIndex: 'scheduledAt', width: 150, render: (value) => dateTime(value) },
                        { title: 'Vật tư', dataIndex: 'materials', ellipsis: true },
                        { title: 'Chi phí', dataIndex: 'cost', width: 130, align: 'right', render: (value) => money(value) },
                      ]}
                      data={(data.scheduleList ?? []).filter((item) => Number(item.cost) > 0)}
                      loading={loading}
                      pagination={false}
                      emptyText="Chưa ghi nhận chi phí bảo trì"
                    />
                  </div>
                </Panel>
              ),
            },
            {
              key: 'documents',
              label: 'Tài liệu',
              children: (
                <Panel title="Tài liệu liên quan" subtitle="Hồ sơ thiết bị, biên bản kiểm tra">
                  <div className="bm-note">
                    Chưa có tài liệu đính kèm. Biên bản kiểm tra và hồ sơ thiết bị được lưu tại văn phòng ban quản lý.
                  </div>
                </Panel>
              ),
            },
          ]}
        />
      ) : null}

      <Modal
        open={open}
        title="Tạo lịch bảo trì"
        okText="Tạo lịch"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={createSchedule}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark initialValues={{ priority: 'NORMAL' }}>
          <Form.Item name="title" label="Nội dung công việc" rules={[{ required: true, message: 'Nhập nội dung' }]}>
            <Input placeholder="Kiểm tra định kỳ thang máy" />
          </Form.Item>
          <Form.Item name="scheduledAt" label="Thời gian" rules={[{ required: true, message: 'Chọn thời gian' }]}>
            <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
          </Form.Item>
          <Form.Item name="assignedTo" label="Nhân viên phụ trách">
            <Select options={(technicians ?? []).map((item) => ({ label: item.name, value: item.name }))} allowClear />
          </Form.Item>
          <Form.Item name="priority" label="Ưu tiên">
            <Select options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
        </Form>
      </Modal>
    </Drawer>
  )
}
