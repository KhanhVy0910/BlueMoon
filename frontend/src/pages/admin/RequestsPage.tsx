import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  App as AntApp,
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Select,
  Tag,
  Upload,
} from 'antd'
import type { UploadFile } from 'antd'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DownloadOutlined,
  ExclamationCircleOutlined,
  PictureOutlined,
  PlusOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { KpiCard } from '../../components/KpiCard'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage, uploadFile } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, exportCsv, priorityColors, priorityLabels } from '../../lib/format'
import type { Apartment, MaintenanceRequest } from '../../types'

const categories = ['Điện', 'Nước', 'Thang máy', 'Vệ sinh', 'An ninh', 'Điều hòa', 'Khác']

export function RequestsPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings } = useUi()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<MaintenanceRequest[]>('/requests')
  const { data: apartments } = useFetch<Apartment[]>('/apartments')
  const { data: technicians } = useFetch<{ id: number; name: string }[]>('/operations/technicians')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string | undefined>()
  const [priority, setPriority] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [assignedTo, setAssignedTo] = useState<string | undefined>()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [files, setFiles] = useState<UploadFile[]>([])
  const [form] = Form.useForm()

  useEffect(() => {
    setStatus(params.get('status') ?? undefined)
    setPriority(params.get('priority') ?? undefined)
  }, [params])

  const isTechnician = user?.role === 'TECHNICIAN'

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!buildingId ||
            (apartments ?? []).some(
              (apartment) => apartment.id === item.apartmentId && apartment.buildingId === buildingId,
            )) &&
          (!category || item.category === category) &&
          (!priority || item.priority === priority) &&
          (!status || item.status === status) &&
          (!assignedTo || item.assignedTo === assignedTo) &&
          (!search ||
            item.code.toLowerCase().includes(search.toLowerCase()) ||
            item.title.toLowerCase().includes(search.toLowerCase()) ||
            item.apartmentCode?.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, buildingId, apartments, category, priority, status, assignedTo, search],
  )

  const stats = useMemo(() => {
    const source = data ?? []
    return {
      newCount: source.filter((item) => item.status === 'NEW').length,
      processing: source.filter((item) => ['RECEIVED', 'PROCESSING'].includes(item.status)).length,
      overdue: source.filter((item) => item.overdue).length,
      completedThisMonth: source.filter(
        (item) => item.status === 'COMPLETED' && item.completedAt && dayjs(item.completedAt).isSame(dayjs(), 'month'),
      ).length,
    }
  }, [data])

  const assignedOptions = Array.from(new Set((data ?? []).map((item) => item.assignedTo).filter(Boolean))) as string[]

  const create = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const created = await api.post<MaintenanceRequest>('/requests', {
        ...values,
        dueDate: values.dueDate ? values.dueDate.format('YYYY-MM-DDTHH:mm:ss') : null,
        assignedTo: values.assignedTo ?? (isTechnician ? user?.fullName : null),
      })
      for (const item of files) {
        if (item.originFileObj) {
          await uploadFile(`/requests/${created.data.id}/attachments`, item.originFileObj)
        }
      }
      message.success('Tạo yêu cầu thành công')
      setOpen(false)
      form.resetFields()
      setFiles([])
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const exportData = () => {
    exportCsv(
      'danh-sach-yeu-cau.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã yêu cầu' },
        { key: 'title', label: 'Tiêu đề' },
        { key: 'category', label: 'Loại sự cố' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'residentName', label: 'Người tạo' },
        { key: 'assignedTo', label: 'Người phụ trách' },
        { key: 'priority', label: 'Ưu tiên', format: (value) => priorityLabels[String(value)] ?? String(value ?? '') },
        { key: 'status', label: 'Trạng thái' },
        { key: 'createdAt', label: 'Ngày tạo' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Phản ánh và yêu cầu"
        subtitle="Tiếp nhận, phân công và theo dõi xử lý phản ánh của cư dân."
        actions={
          <>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
              Tạo yêu cầu nội bộ
            </Button>
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất dữ liệu
            </Button>
          </>
        }
      />

      <div className="bm-grid bm-grid-4">
        <KpiCard label="Mới tạo" value={stats.newCount} sub="Chờ tiếp nhận" icon={<ExclamationCircleOutlined />} tone="blue" />
        <KpiCard label="Đang xử lý" value={stats.processing} sub="Đã tiếp nhận hoặc đang sửa" icon={<ClockCircleOutlined />} tone="orange" />
        <KpiCard label="Quá hạn" value={stats.overdue} sub="Cần ưu tiên xử lý" icon={<ExclamationCircleOutlined />} tone="red" />
        <KpiCard
          label="Hoàn thành trong tháng"
          value={stats.completedThisMonth}
          sub="Yêu cầu đã xử lý xong"
          icon={<CheckCircleOutlined />}
          tone="green"
        />
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel>
          <div className="bm-toolbar">
            <Input.Search
              className="bm-toolbar-search"
              placeholder="Tìm mã yêu cầu, tiêu đề hoặc căn hộ"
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
              placeholder="Loại sự cố"
              style={{ width: 140 }}
              value={category}
              onChange={setCategory}
              options={categories.map((item) => ({ label: item, value: item }))}
            />
            <Select
              allowClear
              placeholder="Ưu tiên"
              style={{ width: 130 }}
              value={priority}
              onChange={setPriority}
              options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))}
            />
            <Select
              allowClear
              placeholder="Trạng thái"
              style={{ width: 145 }}
              value={status}
              onChange={setStatus}
              options={[
                { label: 'Mới tạo', value: 'NEW' },
                { label: 'Đã tiếp nhận', value: 'RECEIVED' },
                { label: 'Đang xử lý', value: 'PROCESSING' },
                { label: 'Đã hoàn thành', value: 'COMPLETED' },
                { label: 'Tạm hoãn', value: 'PAUSED' },
                { label: 'Từ chối', value: 'REJECTED' },
              ]}
            />
            <Select
              allowClear
              placeholder="Phụ trách"
              style={{ width: 170 }}
              value={assignedTo}
              onChange={setAssignedTo}
              options={assignedOptions.map((name) => ({ label: name, value: name }))}
            />
            <div className="bm-toolbar-spacer" />
            <span className="bm-small bm-muted">{filtered.length} yêu cầu</span>
          </div>

          <DataTable<MaintenanceRequest>
            columns={[
              { title: 'Mã', dataIndex: 'code', width: 115, render: (value) => <span className="bm-link">{value}</span> },
              { title: 'Tiêu đề', dataIndex: 'title', width: 230, ellipsis: true },
              { title: 'Loại', dataIndex: 'category', width: 100 },
              { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 90 },
              { title: 'Người tạo', dataIndex: 'residentName', width: 160, ellipsis: true },
              { title: 'Phụ trách', dataIndex: 'assignedTo', width: 150, render: (value) => value || <span className="bm-muted">Chưa giao</span> },
              {
                title: 'Ưu tiên',
                dataIndex: 'priority',
                width: 110,
                render: (value) => <Tag color={priorityColors[value]}>{priorityLabels[value] ?? value}</Tag>,
              },
              { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
              { title: 'Ngày tạo', dataIndex: 'createdAt', width: 145, render: (value) => dateTime(value) },
            ]}
            data={filtered}
            loading={loading}
            onRow={(record) => ({ onClick: () => navigate(`/admin/requests/${record.id}`) })}
            emptyText="Chưa có yêu cầu nào"
          />
        </Panel>
      </div>

      <Modal
        open={open}
        title="Tạo yêu cầu nội bộ"
        width={620}
        okText="Tạo yêu cầu"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={create}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark initialValues={{ category: 'Điện', priority: 'NORMAL' }}>
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề yêu cầu' }]}>
            <Input placeholder="Ví dụ: Rò rỉ nước tại nhà vệ sinh" />
          </Form.Item>
          <div className="bm-grid bm-grid-2">
            <Form.Item name="apartmentId" label="Căn hộ" rules={[{ required: true, message: 'Chọn căn hộ' }]}>
              <Select
                showSearch
                optionFilterProp="label"
                options={(apartments ?? []).map((item) => ({ label: item.code, value: item.id }))}
              />
            </Form.Item>
            <Form.Item name="residentName" label="Người phản ánh">
              <Input placeholder="Tên cư dân (nếu có)" />
            </Form.Item>
            <Form.Item name="category" label="Loại sự cố" rules={[{ required: true, message: 'Chọn loại sự cố' }]}>
              <Select options={categories.map((item) => ({ label: item, value: item }))} />
            </Form.Item>
            <Form.Item name="priority" label="Mức ưu tiên" rules={[{ required: true, message: 'Chọn mức ưu tiên' }]}>
              <Select options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))} />
            </Form.Item>
            <Form.Item name="location" label="Vị trí">
              <Input placeholder="Ví dụ: Nhà vệ sinh phòng ngủ chính" />
            </Form.Item>
            <Form.Item name="dueDate" label="Hạn xử lý">
              <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
            </Form.Item>
          </div>
          {!isTechnician ? (
            <Form.Item name="assignedTo" label="Phân công cho">
              <Select
                allowClear
                placeholder="Chọn nhân viên kỹ thuật"
                options={(technicians ?? []).map((item) => ({ label: item.name, value: item.name }))}
              />
            </Form.Item>
          ) : null}
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={4} placeholder="Mô tả chi tiết sự cố..." />
          </Form.Item>
          <Form.Item label="Ảnh đính kèm" extra="Hỗ trợ JPG, PNG, WEBP hoặc GIF, tối đa 5MB mỗi ảnh.">
            <Upload
              listType="picture-card"
              accept="image/*"
              multiple
              fileList={files}
              beforeUpload={() => false}
              onChange={({ fileList }) => setFiles(fileList)}
            >
              <div style={{ textAlign: 'center' }}>
                <PictureOutlined style={{ fontSize: 18 }} />
                <div style={{ fontSize: 11, marginTop: 4 }}>Thêm ảnh</div>
              </div>
            </Upload>
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
