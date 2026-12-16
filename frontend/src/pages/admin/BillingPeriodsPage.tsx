import { useNavigate } from 'react-router-dom'
import { App as AntApp, Select } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, money } from '../../lib/format'
import type { BillingPeriod, Invoice } from '../../types'

function PeriodInvoices({ period }: { period: BillingPeriod }) {
  const navigate = useNavigate()
  const { data } = useFetch<Invoice[]>(`/invoices?billingPeriodId=${period.id}`, [period.id])
  const list = data ?? []
  if (!list.length) return <div className="bm-level-empty">Kỳ này chưa có hóa đơn.</div>
  return (
    <div>
      <div className="bm-detail-list">
        {list.slice(0, 10).map((invoice) => (
          <div className="bm-detail-line" key={invoice.id}>
            <div>
              <strong>{invoice.invoiceNumber}</strong>
              <div><span>Căn {invoice.apartmentCode} · {invoice.periodName}</span></div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong>{money(invoice.debt)}</strong>
              <div><StatusTag status={invoice.status} /></div>
            </div>
          </div>
        ))}
      </div>
      {list.length > 10 ? (
        <div className="bm-detail-line"><span>…và {list.length - 10} hóa đơn khác</span></div>
      ) : null}
      <div style={{ paddingTop: 10 }}>
        <a onClick={() => navigate('/admin/finance/invoices')}>Mở danh sách hóa đơn</a>
      </div>
    </div>
  )
}

export function BillingPeriodsPage() {
  const { message } = AntApp.useApp()
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  const changeStatus = async (record: BillingPeriod, status: string, reload: () => void) => {
    try {
      await api.patch(`/billing-periods/${record.id}/status`, { status })
      message.success('Đã cập nhật trạng thái kỳ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<BillingPeriod>
      title="Kỳ thanh toán"
      subtitle="Lập kỳ hóa đơn và theo dõi tiến độ thu"
      listUrl="/billing-periods"
      createUrl={isAdmin ? '/billing-periods' : undefined}
      updateUrl={isAdmin ? (id) => `/billing-periods/${id}` : undefined}
      canCreate={isAdmin}
      canEdit={isAdmin}
      fields={[
        { name: 'code', label: 'Mã kỳ', required: true },
        { name: 'name', label: 'Tên kỳ', required: true },
        { name: 'startDate', label: 'Từ ngày', type: 'date', required: true },
        { name: 'endDate', label: 'Đến ngày', type: 'date', required: true },
        { name: 'dueDate', label: 'Hạn thanh toán', type: 'date', required: true },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Bản nháp', value: 'DRAFT' }, { label: 'Đang mở', value: 'OPEN' }, { label: 'Đã đóng', value: 'CLOSED' },
        ] },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      initialValues={(r) => ({
        code: r.code, name: r.name, startDate: r.startDate, endDate: r.endDate,
        dueDate: r.dueDate, status: r.status, note: r.note,
      })}
      columns={[
        { title: 'Mã', dataIndex: 'code', key: 'code' },
        { title: 'Tên kỳ', dataIndex: 'name', key: 'name' },
        { title: 'Bắt đầu', dataIndex: 'startDate', key: 'startDate', render: (v: string) => date(v) },
        { title: 'Kết thúc', dataIndex: 'endDate', key: 'endDate', render: (v: string) => date(v) },
        { title: 'Hạn', dataIndex: 'dueDate', key: 'dueDate', render: (v: string) => date(v) },
        { title: 'Số hóa đơn', dataIndex: 'invoiceCount', key: 'invoiceCount' },
        { title: 'Đã thu', dataIndex: 'paidAmount', key: 'paidAmount', render: (v: number) => money(v) },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={isAdmin ? (record, reload) => (
        <Select
          size="small"
          value={record.status}
          style={{ width: 100 }}
          onChange={(value) => changeStatus(record, value, reload)}
          options={[
            { label: 'Nháp', value: 'DRAFT' },
            { label: 'Mở', value: 'OPEN' },
            { label: 'Đóng', value: 'CLOSED' },
          ]}
        />
      ) : undefined}
      detailExtra={(record) => <PeriodInvoices period={record} />}
    />
  )
}
