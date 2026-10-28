import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntApp, Button, Form, Input, Modal, Select, Tag, Upload } from 'antd'
import { PictureOutlined, PlusOutlined } from '@ant-design/icons'
import type { UploadFile } from 'antd'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage, uploadFile } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, priorityColors, priorityLabels } from '../../lib/format'
import type { MaintenanceRequest } from '../../types'

const categories = ['Điện', 'Nước', 'Thang máy', 'Vệ sinh', 'An ninh', 'Điều hòa', 'Khác']

export function ResidentRequestsPage() {
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<MaintenanceRequest[]>('/resident/requests')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | undefined>()
  const [files, setFiles] = useState<UploadFile[]>([])
  const [form] = Form.useForm()

  const filtered = useMemo(() => (data ?? []).filter((item) => !status || item.status === status), [data, status])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const created = await api.post<MaintenanceRequest>('/resident/requests', values)
      for (const item of files) {
        if (item.originFileObj) {
          await uploadFile(`/resident/requests/${created.data.id}/attachments`, item.originFileObj)
        }
      }
      message.success('Gửi phản ánh thành công. Ban quản lý sẽ tiếp nhận trong thời gian sớm nhất.')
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

  return (
    <>
      <PageHeader
        title="Phản ánh và yêu cầu"
        subtitle="Gửi sự cố tới ban quản lý và theo dõi tiến độ xử lý."
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              form.resetFields()
              form.setFieldsValue({ category: 'Điện', priority: 'NORMAL' })
              setOpen(true)
            }}
          >
            Gửi phản ánh
          </Button>
        }
      />

      <div className="bm-grid bm-grid-4">
        <div className="bm-note">
          <div className="bm-small bm-muted">Tổng yêu cầu</div>
          <strong style={{ fontSize: 22 }}>{data?.length ?? 0}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Mới tạo</div>
          <strong style={{ fontSize: 22 }}>{(data ?? []).filter((item) => item.status === 'NEW').length}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Đang xử lý</div>
          <strong style={{ fontSize: 22 }}>{(data ?? []).filter((item) => ['RECEIVED', 'PROCESSING'].includes(item.status)).length}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Đã hoàn thành</div>
          <strong style={{ fontSize: 22, color: '#18A66A' }}>{(data ?? []).filter((item) => item.status === 'COMPLETED').length}</strong>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel>
          <div className="bm-toolbar">
            <Select
              allowClear
              placeholder="Lọc theo trạng thái"
              style={{ width: 190 }}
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
            <div className="bm-toolbar-spacer" />
            <span className="bm-small bm-muted">{filtered.length} yêu cầu</span>
          </div>

          <DataTable<MaintenanceRequest>
            columns={[
              { title: 'Mã yêu cầu', dataIndex: 'code', width: 120, render: (value) => <span className="bm-link">{value}</span> },
              { title: 'Tiêu đề', dataIndex: 'title', width: 240, ellipsis: true },
              { title: 'Loại sự cố', dataIndex: 'category', width: 110 },
              { title: 'Ưu tiên', dataIndex: 'priority', width: 110, render: (value) => <Tag color={priorityColors[value]}>{priorityLabels[value] ?? value}</Tag> },
              { title: 'Phụ trách', dataIndex: 'assignedTo', width: 160, render: (value) => value || <span className="bm-muted">Chờ phân công</span> },
              { title: 'Ngày gửi', dataIndex: 'createdAt', width: 150, render: (value) => dateTime(value) },
              { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            ]}
            data={filtered}
            loading={loading}
            onRow={(record) => ({ onClick: () => navigate(`/resident/requests/${record.id}`) })}
            emptyText="Bạn chưa gửi phản ánh nào"
          />
        </Panel>
      </div>

      <Modal
        open={open}
        title="Gửi phản ánh mới"
        width={560}
        okText="Gửi phản ánh"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề phản ánh' }]}>
            <Input placeholder="Ví dụ: Rò rỉ nước tại nhà vệ sinh" />
          </Form.Item>
          <div className="bm-grid bm-grid-2">
            <Form.Item name="category" label="Loại sự cố" rules={[{ required: true, message: 'Chọn loại sự cố' }]}>
              <Select options={categories.map((item) => ({ label: item, value: item }))} />
            </Form.Item>
            <Form.Item name="priority" label="Mức độ khẩn cấp" rules={[{ required: true, message: 'Chọn mức độ' }]}>
              <Select options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))} />
            </Form.Item>
          </div>
          <Form.Item name="location" label="Vị trí">
            <Input placeholder="Ví dụ: Nhà vệ sinh phòng ngủ chính" />
          </Form.Item>
          <Form.Item name="description" label="Mô tả chi tiết" rules={[{ required: true, message: 'Nhập mô tả sự cố' }]}>
            <Input.TextArea rows={5} placeholder="Mô tả hiện tượng, thời điểm phát hiện và thông tin liên quan..." />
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
