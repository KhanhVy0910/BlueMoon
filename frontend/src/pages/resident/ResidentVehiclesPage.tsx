import { useState } from 'react'
import { App as AntApp, Button, Form, Input, Modal, Select, Tag } from 'antd'
import { CarOutlined, PlusOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, vehicleTypeLabels } from '../../lib/format'
import type { Vehicle } from '../../types'

export function ResidentVehiclesPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Vehicle[]>('/resident/vehicles')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/resident/vehicles', values)
      message.success('Đăng ký phương tiện thành công')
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
        title="Phương tiện"
        subtitle="Đăng ký xe và theo dõi thẻ gửi xe của căn hộ."
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              form.resetFields()
              form.setFieldsValue({ vehicleType: 'MOTORBIKE' })
              setOpen(true)
            }}
          >
            Đăng ký phương tiện
          </Button>
        }
      />

      <div className="bm-grid bm-grid-3">
        <div className="bm-note">
          <div className="bm-small bm-muted">Tổng phương tiện</div>
          <strong style={{ fontSize: 22 }}>{data?.length ?? 0}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Đang hoạt động</div>
          <strong style={{ fontSize: 22 }}>{(data ?? []).filter((item) => item.status === 'ACTIVE').length}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Xe máy / Ô tô</div>
          <strong style={{ fontSize: 22 }}>
            {(data ?? []).filter((item) => item.vehicleType === 'MOTORBIKE').length} /{' '}
            {(data ?? []).filter((item) => item.vehicleType === 'CAR').length}
          </strong>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel noPadding>
          <DataTable<Vehicle>
            columns={[
              { title: 'Biển số', dataIndex: 'plateNumber', width: 120 },
              { title: 'Loại xe', dataIndex: 'vehicleType', width: 120, render: (value) => vehicleTypeLabels[value] ?? value },
              { title: 'Chủ phương tiện', dataIndex: 'ownerName', width: 170 },
              { title: 'Mã thẻ', dataIndex: 'cardCode', width: 120 },
              { title: 'Chỗ đỗ', dataIndex: 'slot', width: 110 },
              { title: 'Ngày đăng ký', dataIndex: 'registeredAt', width: 130, render: (value) => date(value) },
              { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            ]}
            data={data ?? []}
            loading={loading}
            emptyText="Bạn chưa đăng ký phương tiện"
          />
        </Panel>
      </div>

      <div className="bm-note" style={{ marginTop: 12 }}>
        <CarOutlined /> Phí gửi xe được tính theo số phương tiện đang hoạt động và tự động đưa vào hóa đơn định kỳ. Vui
        lòng liên hệ ban quản lý nếu cần kết thúc đăng ký hoặc đổi chỗ đỗ.
      </div>

      <Modal
        open={open}
        title="Đăng ký phương tiện"
        width={500}
        okText="Đăng ký"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="plateNumber" label="Biển số xe" rules={[{ required: true, message: 'Nhập biển số xe' }]}>
            <Input placeholder="29B-12345" />
          </Form.Item>
          <Form.Item name="vehicleType" label="Loại phương tiện" rules={[{ required: true, message: 'Chọn loại xe' }]}>
            <Select options={Object.entries(vehicleTypeLabels).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Form.Item name="slot" label="Chỗ đỗ mong muốn">
            <Input placeholder="B1-M012" />
          </Form.Item>
          <div className="bm-note">
            <Tag color="orange">Phí gửi xe</Tag> Xe máy: 120.000 ₫/tháng · Ô tô: 1.200.000 ₫/tháng. Phí được tính từ kỳ
            hóa đơn tiếp theo sau khi đăng ký được duyệt.
          </div>
        </Form>
      </Modal>
    </>
  )
}
