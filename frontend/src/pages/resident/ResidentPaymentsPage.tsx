import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { dateTime, money, paymentMethodLabels } from '../../lib/format'
import type { Payment } from '../../types'

export function ResidentPaymentsPage() {
  const { data, loading } = useFetch<Payment[]>('/resident/payments')

  return (
    <div>
      <PageHeader title="Lịch sử thanh toán" subtitle="Các giao dịch thanh toán của bạn" />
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
          data={data ?? []}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
