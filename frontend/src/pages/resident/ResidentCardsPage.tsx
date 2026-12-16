import { useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, Modal, Select, Space } from 'antd'
import { PlusOutlined, ReloadOutlined, WarningOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, usageTypeLabels } from '../../lib/format'
import type { CardAssignment, CardRequest, VehicleRegistration } from '../../types'

export function ResidentCardsPage() {
  const { message } = AntApp.useApp()
  const { data: cards, loading, reload: reloadCards } = useFetch<CardAssignment[]>('/resident/cards')
  const { data: requests, loading: requestsLoading, reload: reloadRequests } = useFetch<CardRequest[]>('/resident/card-requests')
  const { data: vehicles, reload: reloadVehicles } = useFetch<VehicleRegistration[]>('/resident/vehicles')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const activeVehicles = useMemo(
    () => (vehicles ?? []).filter((vehicle) => vehicle.status === 'ACTIVE'),
    [vehicles],
  )

  const readyForPickup = useMemo(
    () =>
      (cards ?? []).filter(
        (card) => !card.endedAt && card.fulfillmentStatus === 'READY_FOR_PICKUP',
      ),
    [cards],
  )

  const reload = () => {
    reloadCards()
    reloadRequests()
    reloadVehicles()
  }

  const openCreate = () => {
    form.resetFields()
    setOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/resident/card-requests', {
        vehicleRegistrationId: values.vehicleRegistrationId,
        note: values.note,
      })
      message.success('Đã gửi yêu cầu thẻ gửi xe, chờ ban quản lý duyệt')
      setOpen(false)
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
        title="Thẻ của tôi"
        subtitle="Thẻ thang máy, thẻ gửi xe và yêu cầu cấp thẻ gửi xe"
        actions={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              disabled={!activeVehicles.length}
              onClick={openCreate}
            >
              Yêu cầu thẻ gửi xe
            </Button>
          </Space>
        }
      />

      {readyForPickup.length ? (
        <div className="bm-filter-note">
          <WarningOutlined /> Bạn có {readyForPickup.length} thẻ đã sẵn sàng. Vui lòng đến phòng kế toán để nhận thẻ.
        </div>
      ) : null}

      {!activeVehicles.length ? (
        <div className="bm-filter-note">
          Bạn cần có xe đã được duyệt tại trang Phương tiện trước khi yêu cầu thẻ gửi xe.
        </div>
      ) : null}

      <Panel title="Yêu cầu thẻ gửi xe" noPadding>
        <DataTable<CardRequest>
          columns={[
            { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate' },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Gửi lúc', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => dateTime(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: 'Kết quả',
              key: 'result',
              render: (_: unknown, record: CardRequest) =>
                record.status === 'REJECTED'
                  ? record.rejectionReason || '—'
                  : record.cardCode
                    ? `Thẻ ${record.cardCode}`
                    : record.note || '—',
            },
          ]}
          data={requests ?? []}
          loading={requestsLoading}
          emptyText="Chưa có yêu cầu thẻ gửi xe"
        />
      </Panel>

      <Panel title="Thẻ đã được cấp" noPadding>
        <DataTable<CardAssignment>
          columns={[
            { title: 'Mã thẻ', dataIndex: 'cardCode', key: 'cardCode' },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Mục đích', dataIndex: 'usageType', key: 'usageType', render: (v: string) => usageTypeLabels[v] ?? v },
            { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate', render: (v: string) => v || '—' },
            { title: 'Cấp lúc', dataIndex: 'issuedAt', key: 'issuedAt', render: (v: string) => dateTime(v) },
            {
              title: 'Trạng thái',
              key: 'status',
              render: (_: unknown, record: CardAssignment) => {
                if (record.endedAt) return <StatusTag status="ENDED" />
                if (record.fulfillmentStatus === 'READY_FOR_PICKUP') {
                  return <StatusTag status="READY_FOR_PICKUP" label="Sẵn sàng nhận tại phòng kế toán" />
                }
                if (record.fulfillmentStatus === 'PENDING_PHYSICAL') {
                  return <StatusTag status="PENDING_PHYSICAL" />
                }
                return <StatusTag status="ACTIVE" />
              },
            },
          ]}
          data={cards ?? []}
          loading={loading}
          emptyText="Chưa có thẻ nào"
        />
      </Panel>

      <Modal
        open={open}
        title="Yêu cầu thẻ gửi xe"
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={saving}
        okText="Gửi yêu cầu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="vehicleRegistrationId"
            label="Chọn xe đã được duyệt"
            rules={[{ required: true, message: 'Chọn xe cần đăng ký thẻ gửi xe' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Chọn xe"
              options={activeVehicles.map((vehicle) => ({
                label: `${vehicle.licensePlate} · Căn ${vehicle.apartmentCode}`,
                value: vehicle.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
