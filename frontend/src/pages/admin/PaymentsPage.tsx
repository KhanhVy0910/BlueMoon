import { useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Select, Space } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, money, paymentMethodLabels } from '../../lib/format'
import type { Invoice, Payment } from '../../types'

export function PaymentsPage() {
  const { message } = AntApp.useApp()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const { data, loading, reload } = useFetch<Payment[]>('/payments')
  const { data: invoices } = useFetch<Invoice[]>('/invoices')

  const payableInvoices = useMemo(
    () => (invoices ?? []).filter((i) => ['ISSUED', 'PARTIALLY_PAID'].includes(i.status) && i.debt > 0),
    [invoices],
  )

  const openCreate = () => {
    form.resetFields()
    setOpen(true)
  }

  const onInvoiceChange = (invoiceId: number) => {
    const invoice = payableInvoices.find((i) => i.id === invoiceId)
    if (invoice) form.setFieldValue('amount', invoice.debt)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/payments', {
        paymentMethod: values.paymentMethod,
        amount: values.amount,
        transactionRef: values.transactionRef,
        note: values.note,
        allocations: [{ invoiceId: values.invoiceId, amount: values.amount }],
      })
      message.success('Đã ghi nhận thanh toán (chờ xác nhận)')
      setOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const confirm = async (record: Payment) => {
    try {
      await api.patch(`/payments/${record.id}/confirm`)
      message.success('Đã xác nhận thanh toán')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const fail = async (record: Payment) => {
    try {
      await api.patch(`/payments/${record.id}/fail`, { reason: 'Thanh toán thất bại' })
      message.success('Đã đánh dấu thất bại')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Thanh toán"
        subtitle="Ghi nhận giao dịch và xác nhận thanh toán"
        actions={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Ghi nhận thanh toán</Button>
          </Space>
        }
      />
      <Panel noPadding>
        <DataTable<Payment>
          columns={[
            { title: 'Mã', dataIndex: 'paymentNumber', key: 'paymentNumber' },
            {
              title: 'Hóa đơn', key: 'invoices',
              render: (_: unknown, record: Payment) => (record.allocations ?? []).map((a) => a.invoiceNumber).join(', '),
            },
            { title: 'Số tiền', dataIndex: 'amount', key: 'amount', render: (v: number) => money(v) },
            { title: 'Phương thức', dataIndex: 'paymentMethod', key: 'paymentMethod', render: (v: string) => paymentMethodLabels[v] ?? v },
            { title: 'Thời điểm', dataIndex: 'paidAt', key: 'paidAt', render: (v: string) => dateTime(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: '', key: 'actions', width: 170,
              render: (_: unknown, record: Payment) =>
                record.status === 'PENDING' ? (
                  <Space size={4}>
                    <Button size="small" type="link" onClick={() => confirm(record)}>Xác nhận</Button>
                    <Button size="small" type="link" danger onClick={() => fail(record)}>Thất bại</Button>
                  </Space>
                ) : null,
            },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>

      <Modal open={open} title="Ghi nhận thanh toán" onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving} okText="Lưu" cancelText="Hủy">
        <Form form={form} layout="vertical" initialValues={{ paymentMethod: 'CASH' }}>
          <Form.Item name="invoiceId" label="Hóa đơn" rules={[{ required: true, message: 'Chọn hóa đơn' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              onChange={onInvoiceChange}
              options={payableInvoices.map((i) => ({
                label: `${i.invoiceNumber} · ${i.apartmentCode} · nợ ${money(i.debt)}`,
                value: i.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="amount" label="Số tiền" rules={[{ required: true, message: 'Nhập số tiền' }]}>
            <InputNumber style={{ width: '100%' }} min={1} />
          </Form.Item>
          <Form.Item name="paymentMethod" label="Phương thức" rules={[{ required: true }]}>
            <Select options={[
              { label: 'Tiền mặt', value: 'CASH' },
              { label: 'Chuyển khoản', value: 'BANK_TRANSFER' },
            ]} />
          </Form.Item>
          <Form.Item name="transactionRef" label="Mã giao dịch">
            <Input />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
