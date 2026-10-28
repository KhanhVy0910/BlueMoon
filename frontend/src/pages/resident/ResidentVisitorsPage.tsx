import { useMemo, useState } from 'react'
import { App as AntApp, Button, DatePicker, Form, Input, Modal, Select, Tag } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime } from '../../lib/format'
import type { Visitor } from '../../types'

export function ResidentVisitorsPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Visitor[]>('/resident/visitors')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | undefined>()
  const [form] = Form.useForm()

  const filtered = useMemo(() => (data ?? []).filter((item) => !status || item.status === status), [data, status])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/resident/visitors', {
        ...values,
        expectedAt: values.expectedAt.format('YYYY-MM-DDTHH:mm:ss'),
      })
      message.success('Đăng ký khách thành công. Vui lòng thông báo mã lượt thăm cho khách.')
      setOpen(false)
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
        title="Khách đến thăm"
        subtitle="Đăng ký khách trước khi đến để lễ tân xác minh nhanh chóng."
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              form.resetFields()
              form.setFieldsValue({ expectedAt: dayjs().add(1, 'hour').minute(0) })
              setOpen(true)
            }}
          >
            Đăng ký khách
          </Button>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 170 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đã đăng ký', value: 'REGISTERED' },
              { label: 'Đang ở trong', value: 'CHECKED_IN' },
              { label: 'Đã rời đi', value: 'CHECKED_OUT' },
              { label: 'Hết hạn', value: 'EXPIRED' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} lượt khách</span>
        </div>

        <DataTable<Visitor>
          columns={[
            { title: 'Mã xác nhận', dataIndex: 'confirmationCode', width: 130, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Tên khách', dataIndex: 'visitorName', width: 180 },
            { title: 'Người đăng ký', dataIndex: 'registrantName', width: 180 },
            { title: 'Thời gian dự kiến', dataIndex: 'expectedAt', width: 160, render: (value) => dateTime(value) },
            { title: 'Giờ vào', dataIndex: 'checkedInAt', width: 150, render: (value) => dateTime(value) },
            { title: 'Giờ ra', dataIndex: 'checkedOutAt', width: 150, render: (value) => dateTime(value) },
            { title: 'Nhân viên xác nhận', dataIndex: 'confirmedBy', width: 160 },
            { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            { title: 'Ghi chú', dataIndex: 'note', width: 240, ellipsis: true },
          ]}
          data={filtered}
          loading={loading}
          emptyText="Chưa đăng ký khách"
        />
        <div className="bm-note warning" style={{ marginTop: 12 }}>
          Mã xác nhận/QR có thời hạn theo thời gian đăng ký và không chứa thông tin cá nhân nhạy cảm. Việc cho khách vào
          vẫn phụ thuộc quy trình xác minh của lễ tân/bảo vệ.
        </div>
      </Panel>

      <Modal
        open={open}
        title="Đăng ký khách đến thăm"
        width={520}
        okText="Đăng ký"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="visitorName" label="Tên khách" rules={[{ required: true, message: 'Nhập tên khách' }]}>
            <Input placeholder="Nguyễn Văn A" />
          </Form.Item>
          <Form.Item name="expectedAt" label="Thời gian dự kiến đến" rules={[{ required: true, message: 'Chọn thời gian' }]}>
            <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={3} placeholder="Mục đích thăm, số người đi cùng..." />
          </Form.Item>
          <div className="bm-note">
            <Tag color="orange">Lưu ý</Tag> Khách cần xuất trình giấy tờ tùy thân tại quầy lễ tân để xác minh trước khi
            vào khu vực căn hộ.
          </div>
        </Form>
      </Modal>
    </>
  )
}
