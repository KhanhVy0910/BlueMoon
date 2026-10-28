import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Select, Spin } from 'antd'
import { HistoryOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, money } from '../../lib/format'
import type { Invoice } from '../../types'

export function ResidentInvoicesPage() {
  const navigate = useNavigate()
  const { data, loading, error } = useFetch<Invoice[]>('/resident/invoices')
  const [status, setStatus] = useState<string | undefined>()

  const filtered = useMemo(
    () => (data ?? []).filter((item) => !status || item.status === status),
    [data, status],
  )
  const totalDebt = (data ?? []).reduce((sum, item) => sum + Number(item.debt), 0)

  if (error) return <Alert type="error" showIcon title={error} />

  return (
    <>
      <PageHeader
        title="Hóa đơn và thanh toán"
        subtitle="Tra cứu hóa đơn định kỳ, số tiền đã thanh toán và công nợ còn lại."
        actions={
          <>
            <Button icon={<WalletOutlined />} onClick={() => navigate('/resident/payments')}>
              Lịch sử thanh toán
            </Button>
          </>
        }
      />

      <div className="bm-grid bm-grid-3">
        <div className="bm-note">
          <div className="bm-small bm-muted">Tổng công nợ hiện tại</div>
          <strong style={{ fontSize: 22, color: totalDebt > 0 ? '#E45151' : '#18A66A' }}>{compactMoney(totalDebt)}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Số hóa đơn</div>
          <strong style={{ fontSize: 22 }}>{data?.length ?? 0}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Hóa đơn chưa tất toán</div>
          <strong style={{ fontSize: 22 }}>{(data ?? []).filter((item) => item.debt > 0).length}</strong>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel>
          <div className="bm-toolbar">
            <Select
              allowClear
              placeholder="Lọc theo trạng thái"
              style={{ width: 190 }}
              value={status}
              onChange={setStatus}
              options={[
                { label: 'Đã phát hành', value: 'ISSUED' },
                { label: 'Thanh toán một phần', value: 'PARTIALLY_PAID' },
                { label: 'Đã thanh toán', value: 'PAID' },
                { label: 'Quá hạn', value: 'OVERDUE' },
              ]}
            />
            <div className="bm-toolbar-spacer" />
            <span className="bm-small bm-muted">{filtered.length} hóa đơn</span>
          </div>

          <Spin spinning={loading}>
            <DataTable<Invoice>
              columns={[
                { title: 'Mã hóa đơn', dataIndex: 'code', width: 190, render: (value) => <span className="bm-link">{value}</span> },
                { title: 'Kỳ thanh toán', dataIndex: 'periodName', width: 130 },
                { title: 'Ngày phát hành', dataIndex: 'issuedAt', width: 140, render: (value) => date(value) },
                { title: 'Hạn thanh toán', dataIndex: 'dueDate', width: 130, render: (value) => date(value) },
                { title: 'Tổng tiền', dataIndex: 'totalAmount', width: 135, align: 'right', render: (value) => money(value) },
                { title: 'Đã thanh toán', dataIndex: 'paidAmount', width: 135, align: 'right', render: (value) => money(value) },
                {
                  title: 'Còn nợ',
                  dataIndex: 'debt',
                  width: 135,
                  align: 'right',
                  render: (value: number) => <span style={{ color: value > 0 ? '#E45151' : undefined }}>{money(value)}</span>,
                },
                { title: 'Trạng thái', dataIndex: 'status', width: 145, render: (value) => <StatusTag status={value} /> },
                {
                  title: '',
                  key: 'actions',
                  width: 90,
                  align: 'center',
                  render: (_: unknown, record: Invoice) => (
                    <Button size="small" onClick={() => navigate(`/resident/invoices/${record.id}`)}>
                      Chi tiết
                    </Button>
                  ),
                },
              ]}
              data={filtered}
              loading={loading}
              onRow={(record) => ({ onClick: () => navigate(`/resident/invoices/${record.id}`) })}
              emptyText="Bạn chưa có hóa đơn nào"
            />
          </Spin>
        </Panel>
      </div>

      <div className="bm-note" style={{ marginTop: 12 }}>
        <HistoryOutlined /> Bạn chỉ có thể xem hóa đơn thuộc căn hộ đang liên kết với tài khoản. Mọi giao dịch thanh toán
        đã xác nhận không thể xóa; nếu cần điều chỉnh, vui lòng liên hệ ban quản lý.
      </div>
    </>
  )
}
