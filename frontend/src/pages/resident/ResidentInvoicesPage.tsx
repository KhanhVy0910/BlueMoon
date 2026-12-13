import { Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { date, money } from '../../lib/format'
import type { Invoice } from '../../types'

export function ResidentInvoicesPage() {
  const navigate = useNavigate()
  const { data, loading } = useFetch<Invoice[]>('/resident/invoices')

  return (
    <div>
      <PageHeader title="Hóa đơn và thanh toán" subtitle="Hóa đơn của các căn hộ liên quan" />
      <Panel noPadding>
        <DataTable<Invoice>
          columns={[
            { title: 'Số hóa đơn', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Kỳ', dataIndex: 'periodName', key: 'periodName' },
            { title: 'Tổng', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => money(v) },
            { title: 'Đã thu', dataIndex: 'paidAmount', key: 'paidAmount', render: (v: number) => money(v) },
            { title: 'Còn nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
            { title: 'Hạn', dataIndex: 'dueDate', key: 'dueDate', render: (v: string) => date(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: '', key: 'actions',
              render: (_: unknown, record: Invoice) => (
                <Button size="small" type="link" onClick={() => navigate(`/resident/invoices/${record.id}`)}>Chi tiết</Button>
              ),
            },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
