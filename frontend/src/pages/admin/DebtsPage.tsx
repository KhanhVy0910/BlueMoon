import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Drawer, Select, Tag } from 'antd'
import { DownloadOutlined, EyeOutlined, FileTextOutlined, TeamOutlined, WarningOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { KpiCard } from '../../components/KpiCard'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useUi } from '../../context/UiContext'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, exportCsv, money, number } from '../../lib/format'
import type { DebtData, Invoice } from '../../types'

interface DebtRow {
  apartmentId: number
  apartmentCode: string
  buildingCode: string
  buildingName: string
  total: number
  paid: number
  debt: number
  overdueDays: number
  overdueDebt: number
  oldestInvoice: string
  invoiceCount: number
}

export function DebtsPage() {
  const navigate = useNavigate()
  const { buildingId, setBuildingId, buildings, periodId, setPeriodId, periods } = useUi()
  const query = new URLSearchParams()
  if (buildingId) query.set('buildingId', String(buildingId))
  if (periodId) query.set('periodId', String(periodId))
  const { data, loading, error } = useFetch<DebtData>(`/finance/debts?${query.toString()}`, [buildingId, periodId])
  const [detail, setDetail] = useState<DebtRow | null>(null)

  const exportData = () => {
    if (!data) return
    exportCsv(
      'bao-cao-cong-no.csv',
      data.rows,
      [
        { key: 'buildingCode', label: 'Tòa nhà' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'total', label: 'Tổng cần thu' },
        { key: 'paid', label: 'Đã thanh toán' },
        { key: 'debt', label: 'Còn nợ' },
        { key: 'oldestInvoice', label: 'Hóa đơn quá hạn lâu nhất' },
        { key: 'overdueDays', label: 'Số ngày quá hạn' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Công nợ"
        subtitle="Theo dõi công nợ theo căn hộ, thời gian quá hạn và giá trị cần thu."
        actions={
          <>
            <Select
              style={{ width: 150 }}
              value={periodId ?? 'ALL'}
              onChange={(value) => setPeriodId(value === 'ALL' ? null : Number(value))}
              options={[
                { label: 'Tất cả kỳ', value: 'ALL' },
                ...periods.map((item) => ({ label: item.name, value: item.id })),
              ]}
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
            <Button icon={<DownloadOutlined />} onClick={exportData} disabled={!data}>
              Xuất báo cáo
            </Button>
          </>
        }
      />

      {error ? <Alert type="error" showIcon title={error} style={{ marginBottom: 14 }} /> : null}

      <div className="bm-grid bm-grid-4">
        <KpiCard
          label="Tổng công nợ"
          value={data ? compactMoney(data.totalDebt) : '—'}
          sub="Số tiền còn phải thu"
          icon={<WalletOutlined />}
          tone="red"
        />
        <KpiCard
          label="Số căn hộ đang nợ"
          value={data ? number(data.apartmentCount) : '—'}
          sub="Căn hộ có hóa đơn chưa thanh toán"
          icon={<TeamOutlined />}
          tone="teal"
        />
        <KpiCard
          label="Tiền quá hạn"
          value={data ? compactMoney(data.overdueDebt) : '—'}
          sub="Giá trị hóa đơn đã quá hạn"
          icon={<WarningOutlined />}
          tone="amber"
        />
        <KpiCard
          label="Quá hạn trên 30 ngày"
          value={data ? number(data.overdue30Count) : '—'}
          sub="Cần ưu tiên xử lý"
          icon={<FileTextOutlined />}
          tone="red"
        />
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel title="Danh sách công nợ" subtitle="Nhấn vào căn hộ để xem các hóa đơn liên quan" noPadding>
          <DataTable<DebtRow>
            columns={[
              { title: 'Tòa nhà', dataIndex: 'buildingCode', width: 80 },
              { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 100, render: (value) => <span className="bm-link">{value}</span> },
              { title: 'Tổng cần thu', dataIndex: 'total', width: 140, align: 'right', render: (value) => money(value) },
              { title: 'Đã thanh toán', dataIndex: 'paid', width: 140, align: 'right', render: (value) => money(value) },
              {
                title: 'Còn nợ',
                dataIndex: 'debt',
                width: 145,
                align: 'right',
                render: (value: number) => <span className="bm-money" style={{ color: '#E45151' }}>{money(value)}</span>,
              },
              { title: 'Hóa đơn quá hạn lâu nhất', dataIndex: 'oldestInvoice', width: 180 },
              {
                title: 'Số ngày quá hạn',
                dataIndex: 'overdueDays',
                width: 130,
                align: 'center',
                render: (value: number) =>
                  value > 0 ? <Tag color={value > 30 ? 'red' : 'orange'}>{value} ngày</Tag> : <span className="bm-muted">—</span>,
              },
              { title: 'Số hóa đơn', dataIndex: 'invoiceCount', width: 100, align: 'center' },
            ]}
            data={data?.rows ?? []}
            loading={loading}
            rowKey="apartmentId"
            onRow={(record) => ({ onClick: () => setDetail(record) })}
            emptyText="Không có công nợ"
          />
        </Panel>
      </div>

      <Drawer
        open={!!detail}
        onClose={() => setDetail(null)}
        size={780}
        title={detail ? `Công nợ căn hộ ${detail.apartmentCode}` : 'Chi tiết công nợ'}
        extra={
          detail ? (
            <Button
              type="primary"
              size="small"
              onClick={() => {
                setDetail(null)
                navigate(`/admin/invoices?apartmentId=${detail.apartmentId}`)
              }}
            >
              Xem hóa đơn
            </Button>
          ) : null
        }
      >
        {detail ? (
          <div className="bm-stack">
            <div className="bm-grid bm-grid-3">
              <div className="bm-note">
                <div className="bm-small bm-muted">Tổng cần thu</div>
                <strong>{money(detail.total)}</strong>
              </div>
              <div className="bm-note">
                <div className="bm-small bm-muted">Đã thanh toán</div>
                <strong style={{ color: '#18A66A' }}>{money(detail.paid)}</strong>
              </div>
              <div className="bm-note">
                <div className="bm-small bm-muted">Còn nợ</div>
                <strong style={{ color: '#E45151' }}>{money(detail.debt)}</strong>
              </div>
            </div>
            <ApartmentInvoices apartmentId={detail.apartmentId} onOpen={(id) => navigate(`/admin/invoices/${id}`)} />
          </div>
        ) : null}
      </Drawer>
    </>
  )
}

function ApartmentInvoices({ apartmentId, onOpen }: { apartmentId: number; onOpen: (id: number) => void }) {
  const { data, loading } = useFetch<Invoice[]>(`/invoices?apartmentId=${apartmentId}`)
  return (
    <DataTable<Invoice>
      columns={[
        { title: 'Mã hóa đơn', dataIndex: 'code', width: 180 },
        { title: 'Kỳ', dataIndex: 'periodName', width: 120 },
        { title: 'Hạn', dataIndex: 'dueDate', width: 110, render: (value) => date(value) },
        { title: 'Tổng', dataIndex: 'totalAmount', width: 125, align: 'right', render: (value) => money(value) },
        { title: 'Còn nợ', dataIndex: 'debt', width: 125, align: 'right', render: (value) => money(value) },
        { title: 'Trạng thái', dataIndex: 'status', width: 140, render: (value) => <StatusTag status={value} /> },
        {
          title: '',
          key: 'open',
          width: 50,
          render: (_: unknown, record: Invoice) => (
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => onOpen(record.id)} />
          ),
        },
      ]}
      data={data ?? []}
      loading={loading}
      pagination={{ pageSize: 8 }}
    />
  )
}
