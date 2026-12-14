import { useNavigate, useParams } from 'react-router-dom'
import { Button } from 'antd'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailPageSkeleton } from '../../components/Skeletons'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { date, money } from '../../lib/format'
import type { Invoice, InvoiceItem } from '../../types'

export function ResidentInvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, loading } = useFetch<Invoice>(id ? `/resident/invoices/${id}` : null, [id])

  if (loading && !data) return <DetailPageSkeleton metaItems={4} twoColumn={false} withTable />

  return (
    <div>
      <PageHeader
        title={data ? `Hóa đơn ${data.invoiceNumber}` : 'Chi tiết hóa đơn'}
        subtitle={data ? `${data.apartmentCode} · ${data.periodName}` : undefined}
        actions={<Button onClick={() => navigate(-1)}>Quay lại</Button>}
      />
      {data ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 16 }}>
            <Panel title="Tổng tiền"><div style={{ fontSize: 20, fontWeight: 700 }}>{money(data.totalAmount)}</div></Panel>
            <Panel title="Đã thanh toán"><div style={{ fontSize: 20, fontWeight: 700 }}>{money(data.paidAmount)}</div></Panel>
            <Panel title="Còn nợ"><div style={{ fontSize: 20, fontWeight: 700, color: '#E45151' }}>{money(data.debt)}</div></Panel>
            <Panel title="Trạng thái / Hạn"><StatusTag status={data.status} /><div style={{ marginTop: 6 }}>{date(data.dueDate)}</div></Panel>
          </div>
          <Panel title="Chi tiết khoản phí" noPadding>
            <DataTable<InvoiceItem>
              columns={[
                { title: 'Nội dung', dataIndex: 'description', key: 'description' },
                { title: 'Số lượng', key: 'quantity', render: (_: unknown, r: InvoiceItem) => `${r.quantity} ${r.unit}` },
                { title: 'Đơn giá', dataIndex: 'unitPrice', key: 'unitPrice', render: (v: number) => money(v) },
                { title: 'Thành tiền', dataIndex: 'amount', key: 'amount', render: (v: number) => money(v) },
              ]}
              data={data.items ?? []}
              loading={loading}
              pagination={false}
            />
          </Panel>
        </>
      ) : null}
    </div>
  )
}
