import { useMemo, useState } from 'react'
import { Button, Input, Segmented } from 'antd'
import { useNavigate } from 'react-router-dom'
import { AlertOutlined, FileTextOutlined, SearchOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { ResidentApartmentFilter } from '../../components/ResidentApartmentFilter'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, money } from '../../lib/format'
import type { Invoice } from '../../types'

export function ResidentInvoicesPage() {
  const navigate = useNavigate()
  const { data, loading } = useFetch<Invoice[]>('/resident/invoices')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [apartmentFilter, setApartmentFilter] = useState('ALL')

  const apartmentRows = useMemo(
    () =>
      (data ?? []).filter(
        (invoice) => apartmentFilter === 'ALL' || String(invoice.apartmentId) === apartmentFilter,
      ),
    [apartmentFilter, data],
  )

  const statusCounts = useMemo(() => {
    const list = apartmentRows
    return {
      ALL: list.length,
      UNPAID: list.filter((item) => item.debt > 0).length,
      OVERDUE: list.filter((item) => item.debt > 0 && (item.overdueDays ?? 0) > 0).length,
      PAID: list.filter((item) => item.status === 'PAID').length,
    }
  }, [apartmentRows])

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return apartmentRows.filter((invoice) => {
      if (statusFilter === 'UNPAID' && invoice.debt <= 0) return false
      if (statusFilter === 'OVERDUE' && !(invoice.debt > 0 && (invoice.overdueDays ?? 0) > 0)) return false
      if (statusFilter === 'PAID' && invoice.status !== 'PAID') return false
      if (!text) return true
      return [invoice.invoiceNumber, invoice.apartmentCode, invoice.periodName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [apartmentRows, query, statusFilter])

  const totals = useMemo(() => {
    const list = apartmentRows
    return {
      debt: list.reduce((sum, item) => sum + item.debt, 0),
      open: list.filter((item) => item.debt > 0).length,
      overdue: list.filter((item) => item.debt > 0 && (item.overdueDays ?? 0) > 0).length,
    }
  }, [apartmentRows])

  return (
    <div>
      <PageHeader title="Hóa đơn và thanh toán" subtitle="Hóa đơn của các căn hộ liên quan" />

      <div className="bm-finance-kpis">
        <KpiCard
          label="Công nợ hiện tại"
          value={compactMoney(totals.debt)}
          sub={`${totals.open} hóa đơn chưa tất toán`}
          icon={<WalletOutlined />}
          tone="orange"
          loading={loading}
        />
        <KpiCard
          label="Hóa đơn mở"
          value={totals.open}
          sub="Cần thanh toán"
          icon={<FileTextOutlined />}
          tone="blue"
          loading={loading}
        />
        <KpiCard
          label="Quá hạn"
          value={totals.overdue}
          sub="Nên thanh toán sớm"
          icon={<AlertOutlined />}
          tone="red"
          loading={loading}
        />
      </div>

      <div className="bm-toolbar">
        <ResidentApartmentFilter value={apartmentFilter} onChange={setApartmentFilter} />
        <Segmented
          value={statusFilter}
          onChange={(value) => setStatusFilter(String(value))}
          options={[
            { label: `Tất cả (${statusCounts.ALL})`, value: 'ALL' },
            { label: `Chưa thanh toán (${statusCounts.UNPAID})`, value: 'UNPAID' },
            { label: `Quá hạn (${statusCounts.OVERDUE})`, value: 'OVERDUE' },
            { label: `Đã thanh toán (${statusCounts.PAID})`, value: 'PAID' },
          ]}
        />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm số hóa đơn, căn hộ..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 230 }}
          />
        </div>
      </div>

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
          data={filtered}
          loading={loading}
          onRow={(record) => ({
            style: { cursor: 'pointer' },
            onClick: (event) => {
              const target = event.target as HTMLElement
              if (target.closest('button, a, input')) return
              navigate(`/resident/invoices/${record.id}`)
            },
          })}
        />
      </Panel>
    </div>
  )
}
