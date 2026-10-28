import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  App as AntApp,
  Button,
  DatePicker,
  Input,
  InputNumber,
  Modal,
  Select,
} from 'antd'
import { DownloadOutlined, PlusOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { compactMoney, dateTime, exportCsv, methodLabels, money } from '../../lib/format'
import type { Invoice, Payment } from '../../types'

export function PaymentsPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings } = useUi()
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Payment[]>('/payments')
  const { data: invoices } = useFetch<Invoice[]>('/invoices')
  const [method, setMethod] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [search, setSearch] = useState('')
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [invoiceId, setInvoiceId] = useState<number | undefined>()
  const [amount, setAmount] = useState<number>(0)
  const [selectedMethod, setSelectedMethod] = useState('BANK_TRANSFER')
  const [paidAt, setPaidAt] = useState<Dayjs>(dayjs())
  const [note, setNote] = useState('')
  const canWrite = user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT'

  const openInvoices = useMemo(
    () =>
      (invoices ?? [])
        .filter((item) => item.status !== 'CANCELLED' && item.status !== 'PAID' && Number(item.debt) > 0)
        .slice(0, 1000)
        .map((item) => ({
          label: `${item.code} · ${item.apartmentCode} · còn ${money(item.debt)}`,
          value: item.id,
          debt: Number(item.debt),
        })),
    [invoices],
  )

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!buildingId || item.buildingId === buildingId) &&
          (!method || item.method === method) &&
          (!status || item.status === status) &&
          (!search ||
            item.code.toLowerCase().includes(search.toLowerCase()) ||
            item.invoiceCode?.toLowerCase().includes(search.toLowerCase()) ||
            item.apartmentCode?.toLowerCase().includes(search.toLowerCase())) &&
          (!range ||
            (dayjs(item.paidAt).isAfter(range[0].startOf('day')) && dayjs(item.paidAt).isBefore(range[1].endOf('day')))),
      ),
    [data, buildingId, method, status, search, range],
  )

  const total = filtered.reduce((sum, item) => sum + Number(item.amount), 0)

  const save = async () => {
    if (!invoiceId || amount <= 0) {
      message.warning('Vui lòng chọn hóa đơn và nhập số tiền thanh toán')
      return
    }
    setSaving(true)
    try {
      await api.post('/payments', {
        invoiceId,
        amount,
        method: selectedMethod,
        paidAt: paidAt.format('YYYY-MM-DDTHH:mm:ss'),
        note,
      })
      message.success('Ghi nhận thanh toán thành công')
      setOpen(false)
      setInvoiceId(undefined)
      setAmount(0)
      setNote('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const exportData = () => {
    exportCsv(
      'danh-sach-thanh-toan.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã giao dịch' },
        { key: 'invoiceCode', label: 'Mã hóa đơn' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'amount', label: 'Số tiền' },
        { key: 'method', label: 'Phương thức', format: (value) => methodLabels[String(value)] ?? String(value ?? '') },
        { key: 'paidAt', label: 'Thời gian' },
        { key: 'recordedBy', label: 'Người ghi nhận' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Thanh toán"
        subtitle="Ghi nhận và đối soát các giao dịch thanh toán của cư dân."
        actions={
          <>
            {canWrite ? (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
                Ghi nhận thanh toán
              </Button>
            ) : null}
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất báo cáo
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm mã giao dịch, hóa đơn hoặc căn hộ"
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
            style={{ width: 160 }}
            placeholder="Phương thức"
            value={method}
            onChange={setMethod}
            options={Object.entries(methodLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            allowClear
            style={{ width: 145 }}
            placeholder="Trạng thái"
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đã xác nhận', value: 'CONFIRMED' },
              { label: 'Đã hoàn tiền', value: 'REFUNDED' },
            ]}
          />
          <DatePicker.RangePicker
            value={range}
            onChange={(value) => setRange(value as [Dayjs, Dayjs] | null)}
            format="DD/MM/YYYY"
            style={{ width: 240 }}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">
            {filtered.length} giao dịch · {compactMoney(total)}
          </span>
        </div>

        <DataTable<Payment>
          columns={[
            { title: 'Mã giao dịch', dataIndex: 'code', width: 190, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Hóa đơn', dataIndex: 'invoiceCode', width: 190 },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 95 },
            { title: 'Số tiền', dataIndex: 'amount', width: 135, align: 'right', render: (value) => money(value) },
            { title: 'Phương thức', dataIndex: 'method', width: 130, render: (value) => methodLabels[value] ?? value },
            { title: 'Thời gian', dataIndex: 'paidAt', width: 155, render: (value) => dateTime(value) },
            { title: 'Người ghi nhận', dataIndex: 'recordedBy', width: 150 },
            { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
          ]}
          data={filtered}
          loading={loading}
          onRow={(record) => ({ onClick: () => navigate(`/admin/invoices/${record.invoiceId}`) })}
          emptyText="Chưa có giao dịch thanh toán"
        />
      </Panel>

      <Modal
        open={open}
        title="Ghi nhận thanh toán"
        okText="Xác nhận"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={save}
        confirmLoading={saving}
        width={520}
      >
        <div className="bm-stack">
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Hóa đơn
            </div>
            <Select
              style={{ width: '100%' }}
              showSearch
              optionFilterProp="label"
              placeholder="Tìm mã hóa đơn, căn hộ..."
              value={invoiceId}
              onChange={(value) => {
                setInvoiceId(value)
                const invoice = openInvoices.find((item) => item.value === value)
                setAmount(invoice?.debt ?? 0)
              }}
              options={openInvoices}
            />
          </div>
          <div className="bm-grid bm-grid-2">
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                Số tiền
              </div>
              <InputNumber
                style={{ width: '100%' }}
                min={1}
                value={amount}
                onChange={(value) => setAmount(Number(value ?? 0))}
                step={1000}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              />
            </div>
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                Phương thức
              </div>
              <Select
                style={{ width: '100%' }}
                value={selectedMethod}
                onChange={setSelectedMethod}
                options={Object.entries(methodLabels).map(([value, label]) => ({ value, label }))}
              />
            </div>
          </div>
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Thời điểm thanh toán
            </div>
            <DatePicker
              showTime
              style={{ width: '100%' }}
              value={paidAt}
              onChange={(value) => value && setPaidAt(value)}
              format="DD/MM/YYYY HH:mm"
            />
          </div>
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Ghi chú
            </div>
            <Input.TextArea rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <div className="bm-note">
            Không thể xóa giao dịch đã xác nhận. Nếu cần sửa sai, hãy tạo nghiệp vụ hoàn tiền hoặc điều chỉnh có lưu vết.
          </div>
        </div>
      </Modal>
    </>
  )
}
