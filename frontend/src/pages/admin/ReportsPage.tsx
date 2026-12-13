import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { money, number } from '../../lib/format'

interface PeriodReport {
  periodId: number
  code: string
  name: string
  status: string
  invoiceCount: number
  totalAmount: number
  paidAmount: number
  debt: number
}

export function ReportsPage() {
  const { data, loading } = useFetch<{ periods: PeriodReport[]; statusCounts: Record<string, number>; apartmentCount: number }>('/reports')

  return (
    <div>
      <PageHeader title="Báo cáo" subtitle="Tổng hợp tài chính theo kỳ thanh toán" />
      <Panel title="Tổng hợp theo kỳ" noPadding>
        <DataTable<PeriodReport>
          columns={[
            { title: 'Mã kỳ', dataIndex: 'code', key: 'code' },
            { title: 'Tên kỳ', dataIndex: 'name', key: 'name' },
            { title: 'Số hóa đơn', dataIndex: 'invoiceCount', key: 'invoiceCount', render: (v: number) => number(v) },
            { title: 'Tổng phát hành', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => money(v) },
            { title: 'Đã thu', dataIndex: 'paidAmount', key: 'paidAmount', render: (v: number) => money(v) },
            { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={data?.periods ?? []}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
