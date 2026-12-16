import { useState } from 'react'
import { App as AntApp, Button, Form, Input, Modal, Select, Space } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { date, vehicleTypeLabels } from '../../lib/format'
import type { VehicleRegistration } from '../../types'

export function ResidentVehiclesPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<VehicleRegistration[]>('/resident/vehicles')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/resident/vehicles', values)
      message.success('Đã gửi đăng ký xe, chờ duyệt')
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
    <div>
      <PageHeader
        title="Phương tiện"
        subtitle="Gửi yêu cầu đăng ký xe cho căn hộ — chờ ban quản lý duyệt"
        actions={<Space><Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setOpen(true) }}>Đăng ký xe</Button></Space>}
      />
      <Panel noPadding>
        <DataTable<VehicleRegistration>
          columns={[
            { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate' },
            { title: 'Loại', dataIndex: 'vehicleType', key: 'vehicleType', render: (v: string) => vehicleTypeLabels[v] ?? v },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Thẻ xe', dataIndex: 'cardCode', key: 'cardCode', render: (v: string) => v || '—' },
            { title: 'Từ ngày', dataIndex: 'startDate', key: 'startDate', render: (v: string) => date(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: 'Ghi chú',
              key: 'note',
              render: (_: unknown, record: VehicleRegistration) => record.rejectionReason || record.note || '—',
            },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>

      <Modal open={open} title="Đăng ký gửi xe" onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving} okText="Gửi đăng ký" cancelText="Hủy">
        <Form form={form} layout="vertical">
          <Form.Item name="licensePlate" label="Biển số" rules={[{ required: true, message: 'Nhập biển số' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="vehicleType" label="Loại xe" rules={[{ required: true, message: 'Chọn loại xe' }]}>
            <Select options={[
              { label: 'Xe máy', value: 'MOTORBIKE' },
              { label: 'Ô tô', value: 'CAR' },
              { label: 'Xe máy điện', value: 'ELECTRIC_MOTORBIKE' },
              { label: 'Xe đạp điện', value: 'ELECTRIC_BICYCLE' },
            ]} />
          </Form.Item>
          <Form.Item name="brand" label="Hãng xe"><Input /></Form.Item>
          <Form.Item name="color" label="Màu sắc"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
