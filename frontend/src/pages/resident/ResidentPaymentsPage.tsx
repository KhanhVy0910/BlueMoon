import { useMemo, useState } from 'react'
import { Input, Segmented } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { ResidentApartmentFilter } from '../../components/ResidentApartmentFilter'
import { useFetch } from '../../lib/hooks'
import { dateTime, money, paymentMethodLabels } from '../../lib/format'
import type { Payment } from '../../types'

export function ResidentPaymentsPage() {
  const { data, loading } = useFetch<Payment[]>('/resident/payments')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [apartmentFilter, setApartmentFilter] = useState('ALL')

  const apartmentRows = useMemo(
    () =>
      (data ?? []).filter(
        (payment) =>
          apartmentFilter === 'ALL' ||
          (payment.allocations ?? []).some(
            (allocation) => String(allocation.apartmentId) === apartmentFilter,
          ),
      ),
    [apartmentFilter, data],
  )

  const statusCounts = useMemo(() => {
    const list = apartmentRows
    return {
      ALL: list.length,
      PENDING: list.filter((item) => item.status === 'PENDING').length,
      CONFIRMED: list.filter((item) => item.status === 'CONFIRMED').length,
      FAILED: list.filter((item) => item.status === 'FAILED').length,
    }
  }, [apartmentRows])

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return apartmentRows.filter((payment) => {
      if (statusFilter !== 'ALL' && payment.status !== statusFilter) return false
      if (!text) return true
      const invoiceNumbers = (payment.allocations ?? []).map((item) => item.invoiceNumber).join(' ')
      return [payment.paymentNumber, invoiceNumbers, paymentMethodLabels[payment.paymentMethod]]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [apartmentRows, query, statusFilter])

  return (
    <div>
      <PageHeader title="Lịch sử thanh toán" subtitle="Các giao dịch thanh toán của bạn" />

      <div className="bm-toolbar">
        <ResidentApartmentFilter value={apartmentFilter} onChange={setApartmentFilter} />
        <Segmented
          value={statusFilter}
          onChange={(value) => setStatusFilter(String(value))}
          options={[
            { label: `Tất cả (${statusCounts.ALL})`, value: 'ALL' },
            { label: `Chờ xác nhận (${statusCounts.PENDING})`, value: 'PENDING' },
            { label: `Đã xác nhận (${statusCounts.CONFIRMED})`, value: 'CONFIRMED' },
            { label: `Thất bại (${statusCounts.FAILED})`, value: 'FAILED' },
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
            { title: 'Hóa đơn', key: 'invoices', render: (_: unknown, r: Payment) => (r.allocations ?? []).map((a) => a.invoiceNumber).join(', ') },
            { title: 'Số tiền', dataIndex: 'amount', key: 'amount', render: (v: number) => money(v) },
            { title: 'Phương thức', dataIndex: 'paymentMethod', key: 'paymentMethod', render: (v: string) => paymentMethodLabels[v] ?? v },
            { title: 'Thời điểm', dataIndex: 'paidAt', key: 'paidAt', render: (v: string) => dateTime(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={filtered}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
