import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntApp, Button, Checkbox, Input, InputNumber, Modal, Select, Space } from 'antd'
import {
  AlertOutlined,
  BankOutlined,
  DownloadOutlined,
  ReloadOutlined,
  SearchOutlined,
  WalletOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailGrid, DetailLayer, DetailStats, DetailTabs } from '../../components/DetailLayer'
import { FinanceHelp } from '../../components/FinanceHelp'
import { LocationFilter, emptyLocation, locationQuery, type LocationValue } from '../../components/LocationFilter'
import { KpiCard } from '../../components/KpiCard'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { compactMoney, exportCsv, money } from '../../lib/format'
import type { Apartment, Invoice } from '../../types'

const agingLabel = (days: number) => {
  if (days <= 0) return 'Trong hạn'
  if (days <= 30) return '1 - 30 ngày'
  if (days <= 60) return '31 - 60 ngày'
  return 'Trên 60 ngày'
}

export function DebtsPage() {
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<Apartment | null>(null)
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  const params = locationQuery(location)
  const queryString = params.toString()
  const { data, loading, reload } = useFetch<Apartment[]>(
    `/finance/debts${queryString ? `?${queryString}` : ''}`,
    [location.buildingId, location.floorId, location.apartmentId],
  )
  const { data: invoices, reload: reloadInvoices } = useFetch<Invoice[]>('/invoices')

  const [collectApartment, setCollectApartment] = useState<Apartment | null>(null)
  const [collectInvoices, setCollectInvoices] = useState<Invoice[]>([])
  const [collectSelected, setCollectSelected] = useState<Record<number, { checked: boolean; amount: number }>>({})
  const [collectMethod, setCollectMethod] = useState('CASH')
  const [collectNote, setCollectNote] = useState('')
  const [collectSaving, setCollectSaving] = useState(false)
  const [collectResult, setCollectResult] = useState<{ paymentNumber: string; amount: number; count: number } | null>(null)

  const openCollect = (apartment: Apartment) => {
    const openInvoices = (invoices ?? []).filter(
      (invoice) =>
        invoice.apartmentId === apartment.id &&
        ['ISSUED', 'PARTIALLY_PAID'].includes(invoice.status) &&
        invoice.debt > 0,
    )
    if (!openInvoices.length) {
      message.info('Căn hộ không còn hóa đơn nào cần thu')
      return
    }
    setCollectApartment(apartment)
    setCollectInvoices(openInvoices)
    const initial: Record<number, { checked: boolean; amount: number }> = {}
    for (const invoice of openInvoices) {
      initial[invoice.id] = { checked: true, amount: invoice.debt }
    }
    setCollectSelected(initial)
    setCollectMethod('CASH')
    setCollectNote('')
    setCollectResult(null)
    setDetail(null)
  }

  const collectTotal = useMemo(
    () =>
      collectInvoices.reduce(
        (sum, invoice) => sum + (collectSelected[invoice.id]?.checked ? Number(collectSelected[invoice.id]?.amount) || 0 : 0),
        0,
      ),
    [collectInvoices, collectSelected],
  )

  const submitCollect = async () => {
    if (!collectApartment) return
    const allocations = collectInvoices
      .filter((invoice) => collectSelected[invoice.id]?.checked)
      .map((invoice) => ({ invoiceId: invoice.id, amount: Number(collectSelected[invoice.id]?.amount) || 0 }))
      .filter((item) => item.amount > 0)
    if (!allocations.length) {
      message.error('Chọn ít nhất một hóa đơn và nhập số tiền cần thu')
      return
    }
    for (const allocation of allocations) {
      const invoice = collectInvoices.find((item) => item.id === allocation.invoiceId)
      if (invoice && allocation.amount > invoice.debt) {
        message.error(`Số tiền thu của ${invoice.invoiceNumber} không được lớn hơn công nợ ${money(invoice.debt)}`)
        return
      }
    }
    const total = allocations.reduce((sum, item) => sum + item.amount, 0)
    setCollectSaving(true)
    try {
      const response = await api.post('/payments', {
        paymentMethod: collectMethod,
        amount: total,
        note: collectNote || undefined,
        allocations,
      })
      setCollectResult({
        paymentNumber: response.data.paymentNumber,
        amount: total,
        count: allocations.length,
      })
      message.success('Đã tạo phiếu thu (chờ xác nhận)')
      reload()
      reloadInvoices()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setCollectSaving(false)
    }
  }

  const overdueByApartment = useMemo(() => {
    const map = new Map<number, number>()
    for (const invoice of invoices ?? []) {
      if (['CANCELLED', 'DRAFT'].includes(invoice.status) || invoice.debt <= 0) continue
      const current = map.get(invoice.apartmentId) ?? 0
      map.set(invoice.apartmentId, Math.max(current, invoice.overdueDays ?? 0))
    }
    return map
  }, [invoices])

  const rows = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (data ?? []).filter((apartment) => {
      if (!text) return true
      return [apartment.apartmentCode, apartment.headName, apartment.buildingCode]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [data, query])

  const totals = useMemo(() => {
    const list = data ?? []
    const total = list.reduce((sum, item) => sum + (item.debt ?? 0), 0)
    const severe = list.filter((item) => (overdueByApartment.get(item.id) ?? 0) > 60).length
    return {
      total,
      count: list.length,
      severe,
      average: list.length ? total / list.length : 0,
    }
  }, [data, overdueByApartment])

  const detailInvoices = useMemo(() => {
    if (!detail) return []
    return (invoices ?? []).filter(
      (invoice) =>
        invoice.apartmentId === detail.id &&
        !['CANCELLED', 'DRAFT'].includes(invoice.status) &&
        invoice.debt > 0,
    )
  }, [detail, invoices])

  const exportData = () => {
    exportCsv(
      `cong-no-${new Date().toISOString().slice(0, 10)}.csv`,
      rows as unknown as Record<string, unknown>[],
      [
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'buildingCode', label: 'Tòa' },
        { key: 'floorNumber', label: 'Tầng' },
        { key: 'headName', label: 'Chủ hộ' },
        { key: 'debt', label: 'Công nợ', format: (value) => money(Number(value)) },
        {
          key: 'id',
          label: 'Tuổi nợ',
          format: (_value, row) => agingLabel(overdueByApartment.get(Number(row.id)) ?? 0),
        },
      ],
    )
  }

  return (
    <div>
      <PageHeader
        title="Công nợ"
        subtitle="Còn phải thu = Hóa đơn đã phát hành − Đã thu xác nhận. Bấm “Thu nợ” để tạo phiếu thu cho hóa đơn còn nợ của căn hộ."
        actions={
          <Space>
            <Button icon={<DownloadOutlined />} onClick={exportData} disabled={!rows.length}>
              Xuất CSV
            </Button>
            <Button icon={<ReloadOutlined />} onClick={reload}>
              Làm mới
            </Button>
          </Space>
        }
      />

      <div className="bm-finance-kpis">
        <KpiCard
          label="Tổng công nợ"
          value={compactMoney(totals.total)}
          sub={`${totals.count} căn hộ còn nợ`}
          icon={<WalletOutlined />}
          tone="orange"
          loading={loading}
        />
        <KpiCard
          label="Nợ trên 60 ngày"
          value={totals.severe}
          sub="Cần ưu tiên xử lý"
          icon={<AlertOutlined />}
          tone="red"
          loading={loading}
        />
        <KpiCard
          label="Nợ trung bình"
          value={compactMoney(totals.average)}
          sub="Trên mỗi căn hộ còn nợ"
          icon={<BankOutlined />}
          tone="blue"
          loading={loading}
        />
      </div>

      <FinanceHelp />
      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm căn hộ, chủ hộ, tòa..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 250 }}
          />
        </div>
        <div className="bm-toolbar-right">
          <Button type="primary" onClick={() => navigate('/admin/finance/payments')}>
            Ghi nhận thanh toán
          </Button>
        </div>
      </div>

      <Panel noPadding>
        <DataTable<Apartment>
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
            { title: 'Tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
            { title: 'Chủ hộ', dataIndex: 'headName', key: 'headName' },
            { title: 'Diện tích', dataIndex: 'area', key: 'area', render: (v: number) => `${v} m²` },
            {
              title: 'Tuổi nợ',
              key: 'aging',
              render: (_: unknown, record: Apartment) => {
                const days = overdueByApartment.get(record.id) ?? 0
                return (
                  <span className={days > 60 ? 'bm-debt-aging is-danger' : 'bm-debt-aging'}>
                    {agingLabel(days)}
                  </span>
                )
              },
            },
            {
              title: 'Công nợ',
              dataIndex: 'debt',
              key: 'debt',
              sorter: (a: Apartment, b: Apartment) => (a.debt ?? 0) - (b.debt ?? 0),
              render: (v: number) => money(v),
            },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: '',
              key: 'actions',
              width: 96,
              render: (_: unknown, record: Apartment) => (
                <Button
                  size="small"
                  type="link"
                  onClick={() => openCollect(record)}
                >
                  Thu nợ
                </Button>
              ),
            },
          ]}
          data={rows}
          loading={loading}
          onRow={(record) => ({
            style: { cursor: 'pointer' },
            onClick: (event) => {
              const target = event.target as HTMLElement
              if (target.closest('button, a, input, .ant-table-selection-column')) return
              setDetail(record)
            },
          })}
        />
      </Panel>

      <Modal
        open={!!collectApartment}
        title={collectApartment ? `Tạo phiếu thu cho căn hộ ${collectApartment.apartmentCode}` : 'Thu nợ căn hộ'}
        onCancel={() => setCollectApartment(null)}
        footer={null}
        width={640}
      >
        {collectResult ? (
          <div className="bm-import-result">
            <div className="bm-import-result-title">Đã tạo phiếu thu {collectResult.paymentNumber}</div>
            <div className="bm-import-summary">
              <span>{money(collectResult.amount)}</span>
              <span>{collectResult.count} hóa đơn</span>
              <span>Trạng thái: Chờ xác nhận</span>
            </div>
            <div className="bm-import-steps" style={{ marginTop: 8 }}>
              Công nợ sẽ giảm sau khi phiếu thu được xác nhận tại trang Thanh toán.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <Button onClick={() => setCollectApartment(null)}>Đóng</Button>
              <Button
                type="primary"
                onClick={() => {
                  setCollectApartment(null)
                  navigate('/admin/finance/payments')
                }}
              >
                Mở trang Thanh toán
              </Button>
            </div>
          </div>
        ) : (
          <div className="bm-import-box">
            <div className="bm-import-steps">
              Tạo <strong>phiếu thu</strong> cho các hóa đơn còn nợ của căn hộ — <strong>không tạo hóa đơn mới</strong>.
              Có thể thu nợ của hóa đơn kỳ cũ đã đóng mà không cần mở lại kỳ; phiếu thu được ghi nhận ở thời điểm hiện tại.
              Phiếu thu sẽ ở trạng thái <strong>Chờ xác nhận</strong>; công nợ giảm sau khi xác nhận.
            </div>
            <div className="bm-collect-list">
              {collectInvoices.map((invoice) => {
                const selected = collectSelected[invoice.id] ?? { checked: false, amount: 0 }
                return (
                  <div className="bm-collect-row" key={invoice.id}>
                    <Checkbox
                      checked={selected.checked}
                      onChange={(event) =>
                        setCollectSelected((prev) => ({
                          ...prev,
                          [invoice.id]: { ...selected, checked: event.target.checked },
                        }))
                      }
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong>{invoice.invoiceNumber}</strong>
                      <div style={{ fontSize: 10.5, color: 'var(--bm-muted)' }}>
                        {invoice.periodName} · Còn nợ {money(invoice.debt)}
                      </div>
                    </div>
                    <InputNumber
                      min={0}
                      max={invoice.debt}
                      disabled={!selected.checked}
                      value={selected.amount}
                      onChange={(value) =>
                        setCollectSelected((prev) => ({
                          ...prev,
                          [invoice.id]: { ...selected, amount: Number(value) || 0 },
                        }))
                      }
                      style={{ width: 140 }}
                    />
                  </div>
                )
              })}
            </div>
            <div className="bm-alloc-summary">
              <span>Tổng tiền thu: <strong>{money(collectTotal)}</strong></span>
              <span>{collectInvoices.filter((item) => collectSelected[item.id]?.checked).length} hóa đơn được chọn</span>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 180px' }}>
                <div className="bm-field-label">Phương thức</div>
                <Select
                  style={{ width: '100%' }}
                  value={collectMethod}
                  onChange={setCollectMethod}
                  options={[
                    { label: 'Tiền mặt', value: 'CASH' },
                    { label: 'Chuyển khoản', value: 'BANK_TRANSFER' },
                  ]}
                />
              </div>
              <div style={{ flex: '2 1 260px' }}>
                <div className="bm-field-label">Ghi chú</div>
                <Input
                  value={collectNote}
                  onChange={(event) => setCollectNote(event.target.value)}
                  placeholder="Ví dụ: thu tiền mặt tại văn phòng"
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => setCollectApartment(null)}>Hủy</Button>
              <Button
                type="primary"
                icon={<WalletOutlined />}
                loading={collectSaving}
                disabled={collectTotal <= 0}
                onClick={submitCollect}
              >
                Tạo phiếu thu
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <DetailLayer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Căn hộ ${detail.apartmentCode}` : ''}
        subtitle={detail ? `${detail.headName ?? 'Chưa có chủ hộ'}${detail.buildingCode ? ` · Tòa ${detail.buildingCode}` : ''}` : undefined}
        status={detail ? <StatusTag status={detail.status} /> : undefined}
        width={560}
        footer={
          detail ? (
            <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
              <Button onClick={() => setDetail(null)}>Đóng</Button>
              <Button
                type="primary"
                icon={<WalletOutlined />}
                onClick={() => openCollect(detail)}
              >
                Thu nợ căn hộ
              </Button>
            </Space>
          ) : null
        }
      >
        {detail ? (
          <>
            <DetailStats
              items={[
                { label: 'Công nợ', value: money(detail.debt), tone: (detail.debt ?? 0) > 0 ? 'danger' : 'default' },
                { label: 'Hóa đơn mở', value: detailInvoices.length },
                { label: 'Tuổi nợ', value: agingLabel(overdueByApartment.get(detail.id) ?? 0) },
              ]}
            />
            <DetailTabs
              items={[
                {
                  key: 'invoices',
                  label: 'Hóa đơn còn nợ',
                  children: (
                    <div className="bm-detail-list">
                      {detailInvoices.map((invoice) => (
                        <div className="bm-detail-line" key={invoice.id}>
                          <div>
                            <strong>{invoice.invoiceNumber}</strong>
                            <div>
                              <span>{invoice.periodName} · Hạn {invoice.dueDate ? invoice.dueDate.slice(0, 10) : '—'}</span>
                            </div>
                          </div>
                          <strong>{money(invoice.debt)}</strong>
                        </div>
                      ))}
                      {!detailInvoices.length ? <span className="bm-muted">Không có hóa đơn còn nợ.</span> : null}
                    </div>
                  ),
                },
                {
                  key: 'info',
                  label: 'Thông tin căn hộ',
                  children: (
                    <DetailGrid
                      items={[
                        { label: 'Căn hộ', value: detail.apartmentCode },
                        { label: 'Tòa', value: detail.buildingCode },
                        { label: 'Tầng', value: detail.floorNumber },
                        { label: 'Chủ hộ', value: detail.headName },
                        { label: 'Diện tích', value: `${detail.area} m²` },
                        { label: 'Loại', value: detail.apartmentType },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </>
        ) : null}
      </DetailLayer>
    </div>
  )
}
