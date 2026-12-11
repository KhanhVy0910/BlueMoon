import { useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Select, Space } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch, useLookup } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { date, meterTypeLabels, number } from '../../lib/format'
import type { Meter, MeterReading } from '../../types'

export function MeterReadingsPage() {
  const { message } = AntApp.useApp()
  const { periods, periodId, setPeriodId } = useUi()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reject, setReject] = useState<MeterReading | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [form] = Form.useForm()
  const meters = useLookup<Meter>('/meters')
  const url = periodId ? `/meter-readings?billingPeriodId=${periodId}` : null
  const { data, loading, reload } = useFetch<MeterReading[]>(url, [periodId])

  const meterOptions = useMemo(
    () => meters.map((m) => ({ label: `${m.meterCode} · ${m.apartmentCode} · ${meterTypeLabels[m.meterType] ?? m.meterType}`, value: m.id })),
    [meters],
  )

  const openCreate = () => {
    form.resetFields()
    form.setFieldsValue({ billingPeriodId: periodId ?? undefined })
    setOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/meter-readings', values)
      message.success('Đã ghi chỉ số')
      setOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const verify = async (record: MeterReading) => {
    try {
      await api.patch(`/meter-readings/${record.id}/verify`)
      message.success('Đã duyệt chỉ số')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const submitReject = async () => {
    if (!reject) return
    if (!rejectReason.trim()) {
      message.error('Nhập lý do từ chối')
      return
    }
    try {
      await api.patch(`/meter-readings/${reject.id}/reject`, { reason: rejectReason })
      message.success('Đã từ chối chỉ số')
      setReject(null)
      setRejectReason('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Chỉ số điện nước"
        subtitle="Ghi nhận và duyệt chỉ số công tơ theo kỳ"
        actions={
          <Space>
            <Select
              style={{ width: 170 }}
              placeholder="Chọn kỳ"
              value={periodId ?? undefined}
              onChange={(v) => setPeriodId(v)}
              options={periods.map((p) => ({ label: p.name, value: p.id }))}
            />
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Ghi chỉ số</Button>
          </Space>
        }
      />
      <Panel noPadding>
        <DataTable<MeterReading>
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Công tơ', dataIndex: 'meterCode', key: 'meterCode' },
            { title: 'Loại', dataIndex: 'meterType', key: 'meterType', render: (v: string) => meterTypeLabels[v] ?? v },
            { title: 'Đầu', dataIndex: 'startReading', key: 'startReading', render: (v: number) => number(v) },
            { title: 'Cuối', dataIndex: 'endReading', key: 'endReading', render: (v: number) => number(v) },
            { title: 'Tiêu thụ', dataIndex: 'consumption', key: 'consumption', render: (v: number) => number(v) },
            { title: 'Ngày ghi', dataIndex: 'readingDate', key: 'readingDate', render: (v: string) => date(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: '', key: 'actions', width: 150,
              render: (_: unknown, record: MeterReading) =>
                record.status === 'PENDING' ? (
                  <Space size={4}>
                    <Button size="small" type="link" onClick={() => verify(record)}>Duyệt</Button>
                    <Button size="small" type="link" danger onClick={() => { setReject(record); setRejectReason('') }}>Từ chối</Button>
                  </Space>
                ) : null,
            },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>

      <Modal open={open} title="Ghi chỉ số công tơ" onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving} okText="Lưu" cancelText="Hủy">
        <Form form={form} layout="vertical">
          <Form.Item name="meterId" label="Công tơ" rules={[{ required: true, message: 'Chọn công tơ' }]}>
            <Select showSearch optionFilterProp="label" options={meterOptions} />
          </Form.Item>
          <Form.Item name="billingPeriodId" label="Kỳ" rules={[{ required: true, message: 'Chọn kỳ' }]}>
            <Select options={periods.map((p) => ({ label: p.name, value: p.id }))} />
          </Form.Item>
          <Space style={{ display: 'flex' }}>
            <Form.Item name="startReading" label="Chỉ số đầu" rules={[{ required: true, message: 'Nhập chỉ số đầu' }]} style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
            <Form.Item name="endReading" label="Chỉ số cuối" rules={[{ required: true, message: 'Nhập chỉ số cuối' }]} style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Space>
          <Form.Item name="readingDate" label="Ngày ghi">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={!!reject} title="Từ chối chỉ số" onCancel={() => setReject(null)} onOk={submitReject} okText="Từ chối" okButtonProps={{ danger: true }} cancelText="Hủy">
        <Input.TextArea rows={3} placeholder="Lý do từ chối" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
      </Modal>
    </div>
  )
}
