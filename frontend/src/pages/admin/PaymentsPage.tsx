import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Segmented, Select, Space } from 'antd'
import { MinusCircleOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailGrid, DetailLayer, DetailStats, DetailTabs } from '../../components/DetailLayer'
import { FinanceHelp } from '../../components/FinanceHelp'
import { LocationFilter, emptyLocation, locationQuery, type LocationValue } from '../../components/LocationFilter'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, money, paymentMethodLabels } from '../../lib/format'
import type { Invoice, Payment } from '../../types'

export function PaymentsPage() {
  const { message } = AntApp.useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const apartmentId = Number(searchParams.get('apartmentId') ?? '') || null
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<Payment | null>(null)
  const [invoiceDetails, setInvoiceDetails] = useState<Record<number, Invoice>>({})
  const [location, setLocation] = useState<LocationValue>(() => ({
    ...emptyLocation,
    apartmentId,
  }))
  const [form] = Form.useForm()
  const params = locationQuery(location)
  const queryString = params.toString()
  const { data, loading, reload } = useFetch<Payment[]>(
    `/payments${queryString ? `?${queryString}` : ''}`,
    [location.buildingId, location.floorId, location.apartmentId],
  )
  const { data: invoices } = useFetch<Invoice[]>(
    `/invoices${queryString ? `?${queryString}` : ''}`,
    [location.buildingId, location.floorId, location.apartmentId],
  )

  const payableInvoices = useMemo(
    () =>
      (invoices ?? []).filter(
        (i) => ['ISSUED', 'PARTIALLY_PAID'].includes(i.status) && i.debt > 0,
      ),
    [invoices],
  )

  const watchedAllocations = Form.useWatch('allocations', form) as
    | { invoiceId?: number; amount?: number }[]
    | undefined
  const watchedAmount = Form.useWatch('amount', form) as number | undefined

  const allocatedTotal = useMemo(
    () =>
      (watchedAllocations ?? []).reduce(
        (sum, item) => sum + (Number(item?.amount) || 0),
        0,
      ),
    [watchedAllocations],
  )

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: data?.length ?? 0 }
    for (const payment of data ?? []) {
      counts[payment.status] = (counts[payment.status] ?? 0) + 1
    }
    return counts
  }, [data])

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (data ?? []).filter((payment) => {
      if (statusFilter !== 'ALL' && payment.status !== statusFilter) return false
      if (!text) return true
      const invoiceNumbers = (payment.allocations ?? []).map((item) => item.invoiceNumber).join(' ')
      return [payment.paymentNumber, invoiceNumbers, paymentMethodLabels[payment.paymentMethod]]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [data, query, statusFilter])

  const openCreate = () => {
    form.resetFields()
    form.setFieldsValue({ paymentMethod: 'CASH', allocations: [{}] })
    setOpen(true)
  }

  const onInvoiceChange = (invoiceId: number, index: number) => {
    const invoice = payableInvoices.find((i) => i.id === invoiceId)
    if (!invoice) return
    form.setFieldValue(['allocations', index, 'amount'], invoice.debt)
    const current = form.getFieldValue('allocations') ?? []
    if (current.length === 1) form.setFieldValue('amount', invoice.debt)
    if (!invoiceDetails[invoiceId]) {
      api
        .get<Invoice>(`/invoices/${invoiceId}`)
        .then((response) => setInvoiceDetails((prev) => ({ ...prev, [invoiceId]: response.data })))
        .catch(() => undefined)
    }
  }

  const selectedDetailInvoices = useMemo(() => {
    const ids = new Set(
      (watchedAllocations ?? [])
        .map((item) => item?.invoiceId)
        .filter((value): value is number => Boolean(value)),
    )
    return Array.from(ids)
      .map((id) => invoiceDetails[id])
      .filter((item): item is Invoice => Boolean(item))
  }, [invoiceDetails, watchedAllocations])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      const allocations = (values.allocations ?? [])
        .filter((item: { invoiceId?: number; amount?: number }) => item?.invoiceId && Number(item.amount) > 0)
        .map((item: { invoiceId: number; amount: number }) => ({
          invoiceId: item.invoiceId,
          amount: Number(item.amount),
        }))
      if (!allocations.length) {
        message.error('Phân bổ số tiền cho ít nhất một hóa đơn')
        return
      }
      const total = allocations.reduce((sum: number, item: { amount: number }) => sum + item.amount, 0)
      const amount = Number(values.amount ?? total)
      if (total > amount) {
        message.error('Tổng phân bổ không được lớn hơn số tiền thanh toán')
        return
      }
      setSaving(true)
      await api.post('/payments', {
        paymentMethod: values.paymentMethod,
        amount,
        transactionRef: values.transactionRef,
        note: values.note,
        allocations,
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
        subtitle="Phiếu thu tiền từ cư dân, phân bổ vào hóa đơn (chỉ tính khi đã xác nhận)"
        actions={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Ghi nhận thanh toán</Button>
          </Space>
        }
      />

      {apartmentId ? (
        <div className="bm-filter-note">
          Đang lọc hóa đơn của căn hộ được chọn.
          <Button type="link" size="small" onClick={() => navigate('/admin/finance/payments')}>
            Bỏ lọc
          </Button>
        </div>
      ) : null}

      <FinanceHelp />
      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
      </div>

      <div className="bm-toolbar">
        <Segmented
          value={statusFilter}
          onChange={(value) => setStatusFilter(String(value))}
          options={[
            { label: `Tất cả (${statusCounts.ALL ?? 0})`, value: 'ALL' },
            { label: `Chờ xác nhận (${statusCounts.PENDING ?? 0})`, value: 'PENDING' },
            { label: `Đã xác nhận (${statusCounts.CONFIRMED ?? 0})`, value: 'CONFIRMED' },
            { label: `Thất bại (${statusCounts.FAILED ?? 0})`, value: 'FAILED' },
          ]}
        />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm mã thanh toán, hóa đơn..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 230 }}
          />
        </div>
      </div>

      <Panel noPadding>
        <DataTable<Payment>
          columns={[
            { title: 'Mã', dataIndex: 'paymentNumber', key: 'paymentNumber' },
            {
              title: 'Nội dung thu', key: 'feeSummary',
              render: (_: unknown, record: Payment) => {
                const allocations = record.allocations ?? []
                if (!allocations.length) return '—'
                return (
                  <div style={{ fontSize: 11, lineHeight: 1.45 }}>
                    {allocations.map((allocation) => (
                      <div key={allocation.invoiceId}>
                        <strong>
                          {allocation.apartmentCode ? `Căn ${allocation.apartmentCode} · ` : ''}
                          {allocation.invoiceNumber}
                        </strong>
                        <span>
                          {allocation.periodName ? ` · ${allocation.periodName}` : ''}
                          {allocation.items?.length
                            ? `: ${allocation.items.map((item) => item.feeTypeName || item.description).join(', ')}`
                            : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )
              },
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
          data={filtered}
          loading={loading}
          onRow={(record) => ({
            style: { cursor: 'pointer' },
            onClick: (event) => {
              const target = event.target as HTMLElement
              if (target.closest('button, a, input, .ant-table-selection-column')) return
              setDetail(record)
            },
          })}
        />
      </Panel>

      <Modal open={open} title="Ghi nhận thanh toán" onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving} okText="Lưu" cancelText="Hủy">
        <Form form={form} layout="vertical" initialValues={{ paymentMethod: 'CASH', allocations: [{}] }}>
          <Form.Item
            name="amount"
            label="Số tiền nhận"
            extra="Để trống để dùng đúng tổng số tiền phân bổ bên dưới."
          >
            <InputNumber style={{ width: '100%' }} min={1} placeholder="Tổng tiền khách thanh toán" />
          </Form.Item>

          <div className="bm-alloc-head">Phân bổ cho hóa đơn</div>
          <Form.List name="allocations">
            {(fields, { add, remove }) => (
              <div className="bm-alloc-list">
                {fields.map(({ key, name, ...rest }) => (
                  <div className="bm-alloc-row" key={key}>
                    <Form.Item
                      {...rest}
                      name={[name, 'invoiceId']}
                      rules={[{ required: true, message: 'Chọn hóa đơn' }]}
                      style={{ flex: '1 1 240px', marginBottom: 0 }}
                    >
                      <Select
                        showSearch
                        optionFilterProp="label"
                        placeholder="Chọn hóa đơn cần thu"
                        onChange={(value: number) => onInvoiceChange(value, name)}
                        options={payableInvoices.map((i) => ({
                          label: `${i.invoiceNumber} · ${i.apartmentCode} · nợ ${money(i.debt)}`,
                          value: i.id,
                        }))}
                      />
                    </Form.Item>
                    <Form.Item
                      {...rest}
                      name={[name, 'amount']}
                      rules={[{ required: true, message: 'Nhập số tiền' }]}
                      style={{ width: 150, marginBottom: 0 }}
                    >
                      <InputNumber style={{ width: '100%' }} min={1} placeholder="Số tiền" />
                    </Form.Item>
                    <Button
                      type="text"
                      danger
                      icon={<MinusCircleOutlined />}
                      disabled={fields.length === 1}
                      onClick={() => remove(name)}
                      aria-label="Xóa phân bổ"
                    />
                  </div>
                ))}
                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({})}>
                  Thêm hóa đơn
                </Button>
              </div>
            )}
          </Form.List>

          {selectedDetailInvoices.length ? (
            <div className="bm-payment-fee-preview">
              <div className="bm-payment-fee-preview-title">Các khoản phí trong hóa đơn được chọn</div>
              {selectedDetailInvoices.map((invoice) => (
                <div key={invoice.id} style={{ marginBottom: 8 }}>
                  <div style={{ fontWeight: 600, marginBottom: 3 }}>
                    {invoice.invoiceNumber} · Căn {invoice.apartmentCode} · {invoice.periodName}
                  </div>
                  {(invoice.items ?? []).map((item) => (
                    <div className="bm-payment-fee-line" key={item.id}>
                      <span>
                        {item.feeTypeName || item.description}{' '}
                        <small>({item.quantity} {item.unit})</small>
                      </span>
                      <strong>{money(item.amount)}</strong>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : null}

          <div className="bm-alloc-summary">
            <span>Tổng phân bổ: <strong>{money(allocatedTotal)}</strong></span>
            <span>
              Còn lại:{' '}
              <strong className={Math.max(0, Number(watchedAmount ?? 0) - allocatedTotal) === 0 && watchedAmount ? 'is-ok' : undefined}>
                {money(Math.max(0, Number(watchedAmount ?? 0) - allocatedTotal))}
              </strong>
            </span>
          </div>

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

      <DetailLayer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Thanh toán ${detail.paymentNumber}` : ''}
        subtitle={detail ? (detail.allocations ?? []).map((item) => item.invoiceNumber).join(', ') || 'Không có phân bổ' : undefined}
        status={detail ? <StatusTag status={detail.status} /> : undefined}
        width={560}
        footer={
          detail ? (
            <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
              <Button onClick={() => setDetail(null)}>Đóng</Button>
              {detail.status === 'PENDING' ? (
                <>
                  <Button
                    danger
                    onClick={() => {
                      const target = detail
                      setDetail(null)
                      void fail(target)
                    }}
                  >
                    Thất bại
                  </Button>
                  <Button
                    type="primary"
                    onClick={() => {
                      const target = detail
                      setDetail(null)
                      void confirm(target)
                    }}
                  >
                    Xác nhận
                  </Button>
                </>
              ) : null}
            </Space>
          ) : null
        }
      >
        {detail ? (
          <>
            <DetailStats
              items={[
                { label: 'Số tiền', value: money(detail.amount), tone: 'success' },
                { label: 'Phương thức', value: paymentMethodLabels[detail.paymentMethod] ?? detail.paymentMethod },
              ]}
            />
            <DetailTabs
              items={[
                {
                  key: 'allocations',
                  label: 'Phân bổ',
                  children: (
                    <div className="bm-detail-list">
                      {(detail.allocations ?? []).map((item) => (
                        <div key={item.invoiceId} style={{ padding: '10px 0', borderBottom: '1px solid var(--bm-border)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                            <strong>{item.invoiceNumber}</strong>
                            <strong>Phân bổ: {money(item.amount)}</strong>
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--bm-muted)', marginTop: 2 }}>
                            {item.apartmentCode ? `Căn ${item.apartmentCode}` : ''}
                            {item.periodName ? ` · ${item.periodName}` : ''}
                            {item.invoiceTotal != null ? ` · Tổng hóa đơn ${money(item.invoiceTotal)}` : ''}
                          </div>
                          {item.items?.length ? (
                            <div style={{ marginTop: 6 }}>
                              {item.items.map((fee, index) => (
                                <div className="bm-payment-fee-line" key={`${item.invoiceId}-${index}`}>
                                  <span>
                                    {fee.feeTypeName || fee.description}{' '}
                                    <small>({fee.quantity} {fee.unit} × {money(fee.unitPrice)})</small>
                                  </span>
                                  <strong>{money(fee.amount)}</strong>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ))}
                      {!(detail.allocations ?? []).length ? <span className="bm-muted">Không có phân bổ.</span> : null}
                    </div>
                  ),
                },
                {
                  key: 'info',
                  label: 'Thông tin',
                  children: (
                    <DetailGrid
                      items={[
                        { label: 'Thời điểm', value: dateTime(detail.paidAt) },
                        { label: 'Xác nhận lúc', value: detail.confirmedAt ? dateTime(detail.confirmedAt) : '—' },
                        { label: 'Mã giao dịch', value: detail.transactionRef },
                        { label: 'Ghi chú', value: detail.note },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </>
        ) : null}
      </DetailLayer>
    </div>
  )
}
