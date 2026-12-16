import { useEffect, useMemo, useState, type Key } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntApp, Button, Input, Modal, Segmented, Select, Space } from 'antd'
import { FileAddOutlined, ReloadOutlined, SearchOutlined, WalletOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailGrid, DetailLayer, DetailStats, DetailTabs } from '../../components/DetailLayer'
import { FinanceHelp } from '../../components/FinanceHelp'
import { LocationFilter, emptyLocation, locationQuery, type LocationValue } from '../../components/LocationFilter'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { date, money } from '../../lib/format'
import type { Invoice, InvoiceItem } from '../../types'

export function InvoicesPage() {
  const { message } = AntApp.useApp()
  const navigate = useNavigate()
  const { periods } = useUi()
  const [periodId, setPeriodId] = useState<number | null>(null)
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  const [generating, setGenerating] = useState(false)
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [detail, setDetail] = useState<(Invoice & { items?: InvoiceItem[] }) | null>(null)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([])
  const [bulkLoading, setBulkLoading] = useState(false)
  useEffect(() => {
    if (periodId == null && periods.length) setPeriodId(periods[0].id)
  }, [periodId, periods])
  const params = locationQuery(location)
  if (periodId) params.set('billingPeriodId', String(periodId))
  const url = `/invoices${params.toString() ? `?${params.toString()}` : ''}`
  const { data, loading, reload } = useFetch<Invoice[]>(url, [
    periodId,
    location.buildingId,
    location.floorId,
    location.apartmentId,
  ])

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: data?.length ?? 0 }
    for (const invoice of data ?? []) {
      counts[invoice.status] = (counts[invoice.status] ?? 0) + 1
    }
    return counts
  }, [data])

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (data ?? []).filter((invoice) => {
      if (statusFilter !== 'ALL' && invoice.status !== statusFilter) return false
      if (!text) return true
      return [invoice.invoiceNumber, invoice.apartmentCode, invoice.periodName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [data, query, statusFilter])

  const selectedDrafts = useMemo(
    () => (data ?? []).filter((invoice) => selectedRowKeys.includes(invoice.id) && invoice.status === 'DRAFT'),
    [data, selectedRowKeys],
  )

  const generate = async () => {
    if (!periodId) {
      message.error('Vui lòng chọn kỳ thanh toán')
      return
    }
    setGenerating(true)
    try {
      const response = await api.post('/invoices/generate', { billingPeriodId: periodId, buildingId: location.buildingId })
      message.success(`Đã tạo ${response.data.created} hóa đơn, bỏ qua ${response.data.skipped}`)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setGenerating(false)
    }
  }

  const issue = async (record: Invoice) => {
    try {
      await api.patch(`/invoices/${record.id}/issue`)
      message.success('Đã phát hành hóa đơn')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const issueSelected = async () => {
    if (!selectedDrafts.length) {
      message.error('Chọn ít nhất một hóa đơn nháp để phát hành')
      return
    }
    setBulkLoading(true)
    let done = 0
    try {
      for (const invoice of selectedDrafts) {
        await api.patch(`/invoices/${invoice.id}/issue`)
        done++
      }
      message.success(`Đã phát hành ${done} hóa đơn nháp`)
      setSelectedRowKeys([])
      reload()
    } catch (error) {
      message.error(`${done ? `Đã phát hành ${done} hóa đơn. ` : ''}${errorMessage(error)}`)
      reload()
    } finally {
      setBulkLoading(false)
    }
  }

  const submitCancel = async () => {
    if (!cancelTarget) return
    if (!cancelReason.trim()) {
      message.error('Nhập lý do hủy')
      return
    }
    try {
      await api.patch(`/invoices/${cancelTarget.id}/cancel`, { reason: cancelReason })
      message.success('Đã hủy hóa đơn')
      setCancelTarget(null)
      setCancelReason('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const openDetail = async (record: Invoice) => {
    try {
      const response = await api.get<Invoice>(`/invoices/${record.id}`)
      setDetail(response.data)
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Hóa đơn"
        subtitle="Khoản phải thu theo kỳ của từng căn hộ, gồm các dòng phí (quản lý, điện, nước, xe…)"
        actions={
          <Space>
            <Select
              style={{ width: 170 }} placeholder="Chọn kỳ" value={periodId ?? undefined}
              onChange={(v) => setPeriodId(v)}
              options={periods.map((p) => ({ label: p.name, value: p.id }))}
            />
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<FileAddOutlined />} loading={generating} onClick={generate}>Tạo hóa đơn</Button>
          </Space>
        }
      />

      <FinanceHelp />
      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
      </div>

      <div className="bm-toolbar">
        <Segmented
          value={statusFilter}
          onChange={(value) => {
            setStatusFilter(String(value))
            setSelectedRowKeys([])
          }}
          options={[
            { label: `Tất cả (${statusCounts.ALL ?? 0})`, value: 'ALL' },
            { label: `Nháp (${statusCounts.DRAFT ?? 0})`, value: 'DRAFT' },
            { label: `Đã phát hành (${statusCounts.ISSUED ?? 0})`, value: 'ISSUED' },
            { label: `Một phần (${statusCounts.PARTIALLY_PAID ?? 0})`, value: 'PARTIALLY_PAID' },
            { label: `Đã thu (${statusCounts.PAID ?? 0})`, value: 'PAID' },
            { label: `Đã hủy (${statusCounts.CANCELLED ?? 0})`, value: 'CANCELLED' },
          ]}
        />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm số hóa đơn, căn hộ..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 220 }}
          />
          <Button
            type="primary"
            ghost
            loading={bulkLoading}
            disabled={!selectedDrafts.length}
            onClick={issueSelected}
          >
            Phát hành đã chọn ({selectedDrafts.length})
          </Button>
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
              title: '', key: 'actions', width: 190,
              render: (_: unknown, record: Invoice) => (
                <Space size={4}>
                  <Button size="small" type="link" onClick={() => openDetail(record)}>Xem</Button>
                  {record.status === 'DRAFT' ? (
                    <Button size="small" type="link" onClick={() => issue(record)}>Phát hành</Button>
                  ) : null}
                  {record.status !== 'CANCELLED' && record.status !== 'PAID' ? (
                    <Button size="small" type="link" danger onClick={() => { setCancelTarget(record); setCancelReason('') }}>Hủy</Button>
                  ) : null}
                </Space>
              ),
            },
          ]}
          data={filtered}
          loading={loading}
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys),
            getCheckboxProps: (record: Invoice) => ({ disabled: record.status !== 'DRAFT' }),
          }}
          onRow={(record) => ({
            style: { cursor: 'pointer' },
            onClick: (event) => {
              const target = event.target as HTMLElement
              if (target.closest('button, a, input, .ant-table-selection-column')) return
              void openDetail(record)
            },
          })}
        />
      </Panel>

      <Modal open={!!cancelTarget} title="Hủy hóa đơn" onCancel={() => setCancelTarget(null)} onOk={submitCancel} okText="Hủy hóa đơn" okButtonProps={{ danger: true }} cancelText="Đóng">
        <Input.TextArea rows={3} placeholder="Lý do hủy" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
      </Modal>

      <DetailLayer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Hóa đơn ${detail.invoiceNumber}` : ''}
        subtitle={detail ? `Căn hộ ${detail.apartmentCode} · ${detail.periodName}` : undefined}
        status={detail ? <StatusTag status={detail.status} /> : undefined}
        width={640}
        footer={
          detail ? (
            <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
              <Button onClick={() => setDetail(null)}>Đóng</Button>
              {detail.status === 'DRAFT' ? (
                <Button
                  onClick={() => {
                    const target = detail
                    setDetail(null)
                    void issue(target)
                  }}
                >
                  Phát hành
                </Button>
              ) : null}
              {detail.status !== 'CANCELLED' && detail.status !== 'DRAFT' ? (
                <Button
                  icon={<WalletOutlined />}
                  onClick={() => navigate(`/admin/finance/payments?apartmentId=${detail.apartmentId}`)}
                >
                  Ghi nhận thanh toán
                </Button>
              ) : null}
              {detail.status !== 'CANCELLED' && detail.status !== 'PAID' ? (
                <Button
                  danger
                  onClick={() => {
                    setCancelTarget(detail)
                    setCancelReason('')
                    setDetail(null)
                  }}
                >
                  Hủy
                </Button>
              ) : null}
            </Space>
          ) : null
        }
      >
        {detail ? (
          <>
            <DetailStats
              items={[
                { label: 'Tổng tiền', value: money(detail.totalAmount) },
                { label: 'Đã thu', value: money(detail.paidAmount), tone: 'success' },
                { label: 'Còn nợ', value: money(detail.debt), tone: detail.debt > 0 ? 'danger' : 'default' },
              ]}
            />
            <DetailTabs
              items={[
                {
                  key: 'items',
                  label: 'Chi tiết phí',
                  children: (
                    <div className="bm-detail-list">
                      {(detail.items ?? []).map((item) => (
                        <div className="bm-detail-line" key={item.id}>
                          <div>
                            <strong>{item.description}</strong>
                            <div>
                              <span>{item.quantity} {item.unit} × {money(item.unitPrice)}</span>
                            </div>
                          </div>
                          <strong>{money(item.amount)}</strong>
                        </div>
                      ))}
                      {!(detail.items ?? []).length ? <span className="bm-muted">Chưa có chi tiết phí.</span> : null}
                    </div>
                  ),
                },
                {
                  key: 'info',
                  label: 'Thông tin',
                  children: (
                    <DetailGrid
                      items={[
                        { label: 'Căn hộ', value: detail.apartmentCode },
                        { label: 'Kỳ', value: detail.periodName },
                        { label: 'Hạn thanh toán', value: date(detail.dueDate) },
                        { label: 'Phát hành lúc', value: detail.issuedAt ? date(detail.issuedAt) : '—' },
                        { label: 'Lý do hủy', value: detail.cancelReason },
                        { label: 'Ghi chú', value: detail.note },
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
