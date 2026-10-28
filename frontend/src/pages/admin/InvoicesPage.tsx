import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Alert,
  App as AntApp,
  Button,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'antd'
import { DownloadOutlined, FileAddOutlined, EyeOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, dateTime, exportCsv, money, number, statusLabels } from '../../lib/format'
import type { Invoice } from '../../types'

interface PreviewItem {
  apartmentId: number
  apartmentCode: string
  area: number
  items: { description: string; quantity: number; unitPrice: number; amount: number }[]
  total: number
  exists: boolean
}

interface PreviewResponse {
  period: { id: number; name: string }
  apartments: PreviewItem[]
  totalApartments: number
  totalAmount: number
}

export function InvoicesPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings, periods, periodId, setPeriodId } = useUi()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Invoice[]>('/invoices')
  const [status, setStatus] = useState<string | undefined>()
  const [search, setSearch] = useState('')
  const [apartmentId, setApartmentId] = useState<number | undefined>()
  const [createOpen, setCreateOpen] = useState(false)
  const [preview, setPreview] = useState<PreviewResponse | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [generateLoading, setGenerateLoading] = useState(false)
  const [createPeriodId, setCreatePeriodId] = useState<number | undefined>(periodId ?? undefined)
  const [createBuildingId, setCreateBuildingId] = useState<number | null>(buildingId)
  const canWrite = user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT'

  useEffect(() => {
    setStatus(params.get('status') ?? undefined)
    const apt = params.get('apartmentId')
    setApartmentId(apt ? Number(apt) : undefined)
    if (params.get('create') === '1' && canWrite) {
      setCreateOpen(true)
    }
  }, [params, canWrite])

  useEffect(() => {
    setCreatePeriodId(periodId ?? periods[0]?.id)
    setCreateBuildingId(buildingId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodId, buildingId])

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!periodId || item.periodId === periodId) &&
          (!buildingId || item.buildingId === buildingId) &&
          (!status || item.status === status) &&
          (!apartmentId || item.apartmentId === apartmentId) &&
          (!search ||
            item.code.toLowerCase().includes(search.toLowerCase()) ||
            item.apartmentCode?.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, periodId, buildingId, status, apartmentId, search],
  )

  const summary = useMemo(
    () => ({
      total: filtered.reduce((sum, item) => sum + Number(item.totalAmount), 0),
      paid: filtered.reduce((sum, item) => sum + Number(item.paidAmount), 0),
      debt: filtered.reduce((sum, item) => sum + Number(item.debt), 0),
    }),
    [filtered],
  )

  const exportData = () => {
    exportCsv(
      'danh-sach-hoa-don.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã hóa đơn' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'periodName', label: 'Kỳ thanh toán' },
        { key: 'issuedAt', label: 'Ngày phát hành' },
        { key: 'dueDate', label: 'Hạn thanh toán' },
        { key: 'totalAmount', label: 'Tổng tiền' },
        { key: 'paidAmount', label: 'Đã thanh toán' },
        { key: 'debt', label: 'Còn nợ' },
        { key: 'status', label: 'Trạng thái', format: (value) => statusLabels[String(value)] ?? String(value ?? '') },
      ],
    )
  }

  const runPreview = async () => {
    if (!createPeriodId) {
      message.warning('Vui lòng chọn kỳ thanh toán')
      return
    }
    setPreviewLoading(true)
    try {
      const response = await api.post<PreviewResponse>('/invoices/preview', {
        periodId: createPeriodId,
        buildingId: createBuildingId,
      })
      setPreview(response.data)
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setPreviewLoading(false)
    }
  }

  const generate = async () => {
    if (!createPeriodId) return
    setGenerateLoading(true)
    try {
      const response = await api.post('/invoices/generate', {
        periodId: createPeriodId,
        buildingId: createBuildingId,
      })
      message.success(
        `Đã phát hành ${response.data.created} hóa đơn, bỏ qua ${response.data.skipped} căn hộ. Tổng giá trị ${money(
          response.data.total,
        )}.`,
      )
      setCreateOpen(false)
      setPreview(null)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setGenerateLoading(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Hóa đơn"
        subtitle="Quản lý hóa đơn định kỳ, theo dõi thanh toán và phát hành hóa đơn hàng loạt."
        actions={
          <>
            {canWrite ? (
              <Button
                type="primary"
                icon={<FileAddOutlined />}
                onClick={() => {
                  setPreview(null)
                  setCreateOpen(true)
                }}
              >
                Tạo hóa đơn
              </Button>
            ) : null}
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất dữ liệu
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar">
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
          <Select
            allowClear
            style={{ width: 170 }}
            placeholder="Trạng thái"
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đã phát hành', value: 'ISSUED' },
              { label: 'Thanh toán một phần', value: 'PARTIALLY_PAID' },
              { label: 'Đã thanh toán', value: 'PAID' },
              { label: 'Quá hạn', value: 'OVERDUE' },
              { label: 'Đã hủy', value: 'CANCELLED' },
            ]}
          />
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm mã hóa đơn hoặc căn hộ"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} hóa đơn</span>
        </div>

        <div className="bm-inline" style={{ marginBottom: 12, gap: 22 }}>
          <span className="bm-small bm-muted">
            Tổng: <strong style={{ color: '#202631' }}>{compactMoney(summary.total)}</strong>
          </span>
          <span className="bm-small bm-muted">
            Đã thu: <strong style={{ color: '#18A66A' }}>{compactMoney(summary.paid)}</strong>
          </span>
          <span className="bm-small bm-muted">
            Còn nợ: <strong style={{ color: '#E45151' }}>{compactMoney(summary.debt)}</strong>
          </span>
          {apartmentId ? (
            <Tag color="orange">Đang lọc theo căn hộ #{apartmentId}</Tag>
          ) : null}
        </div>

        <DataTable<Invoice>
          columns={[
            { title: 'Mã hóa đơn', dataIndex: 'code', width: 190, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 95 },
            { title: 'Kỳ', dataIndex: 'periodName', width: 115 },
            { title: 'Ngày phát hành', dataIndex: 'issuedAt', width: 140, render: (value) => dateTime(value) },
            { title: 'Hạn thanh toán', dataIndex: 'dueDate', width: 130, render: (value) => date(value) },
            { title: 'Tổng tiền', dataIndex: 'totalAmount', width: 130, align: 'right', render: (value) => money(value) },
            { title: 'Đã trả', dataIndex: 'paidAmount', width: 125, align: 'right', render: (value) => money(value) },
            {
              title: 'Còn nợ',
              dataIndex: 'debt',
              width: 130,
              align: 'right',
              render: (value: number) => <span style={{ color: value > 0 ? '#E45151' : undefined }}>{money(value)}</span>,
            },
            { title: 'Trạng thái', dataIndex: 'status', width: 145, render: (value) => <StatusTag status={value} /> },
            {
              title: 'Thao tác',
              key: 'actions',
              width: 60,
              align: 'center',
              render: (_: unknown, record: Invoice) => (
                <Button
                  type="text"
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={(event) => {
                    event.stopPropagation()
                    navigate(`/admin/invoices/${record.id}`)
                  }}
                />
              ),
            },
          ]}
          data={filtered}
          loading={loading}
          onRow={(record) => ({ onClick: () => navigate(`/admin/invoices/${record.id}`) })}
          emptyText="Không có hóa đơn phù hợp"
        />
      </Panel>

      <Modal
        open={createOpen}
        title="Phát hành hóa đơn hàng loạt"
        width={820}
        onCancel={() => {
          setCreateOpen(false)
          setPreview(null)
        }}
        footer={[
          <Button key="cancel" onClick={() => setCreateOpen(false)}>
            Hủy
          </Button>,
          <Button key="preview" loading={previewLoading} onClick={runPreview}>
            Xem trước
          </Button>,
          <Button
            key="generate"
            type="primary"
            disabled={!preview}
            loading={generateLoading}
            onClick={generate}
          >
            Phát hành hóa đơn
          </Button>,
        ]}
      >
        <div className="bm-stack">
          <div className="bm-grid bm-grid-2">
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                Kỳ thanh toán
              </div>
              <Select
                style={{ width: '100%' }}
                value={createPeriodId}
                onChange={(value) => {
                  setCreatePeriodId(value)
                  setPreview(null)
                }}
                options={periods.map((item) => ({ label: item.name, value: item.id }))}
              />
            </div>
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                Phạm vi tòa nhà
              </div>
              <Select
                style={{ width: '100%' }}
                value={createBuildingId ?? 'ALL'}
                onChange={(value) => {
                  setCreateBuildingId(value === 'ALL' ? null : Number(value))
                  setPreview(null)
                }}
                options={[
                  { label: 'Tất cả tòa nhà', value: 'ALL' },
                  ...buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
                ]}
              />
            </div>
          </div>

          <Alert
            type="info"
            showIcon
            title="Quy trình phát hành"
            description="Hệ thống lấy diện tích, chỉ số điện nước và phương tiện đang hoạt động để tính phí. Hóa đơn đã tồn tại trong cùng kỳ sẽ được bỏ qua để tránh trùng lặp."
          />

          {preview ? (
            <>
              <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
                <span className="bm-small bm-muted">
                  {preview.period.name} · {number(preview.totalApartments)} căn hộ
                </span>
                <span className="bm-small">
                  Tổng dự kiến: <strong>{money(preview.totalAmount)}</strong>
                </span>
              </div>
              <Table
                size="small"
                rowKey="apartmentId"
                pagination={{ pageSize: 6, showSizeChanger: false }}
                dataSource={preview.apartments}
                columns={[
                  { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 90 },
                  { title: 'Diện tích', dataIndex: 'area', width: 95, render: (value) => `${value} m²` },
                  { title: 'Số khoản phí', width: 110, render: (_, record) => record.items.length },
                  { title: 'Tổng tiền', dataIndex: 'total', width: 140, align: 'right', render: (value) => money(value) },
                  {
                    title: 'Trạng thái',
                    dataIndex: 'exists',
                    width: 110,
                    render: (value: boolean) => (value ? <Tag color="default">Đã có</Tag> : <Tag color="green">Sẽ tạo</Tag>),
                  },
                ]}
              />
            </>
          ) : (
            <div className="bm-note">Chọn kỳ và phạm vi, sau đó nhấn “Xem trước” để kiểm tra dữ liệu trước khi phát hành.</div>
          )}
        </div>
      </Modal>
    </>
  )
}
