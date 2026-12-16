import { useEffect, useMemo, useState } from 'react'
import { Button, Select, Space, Tag } from 'antd'
import {
  CheckCircleOutlined,
  DownloadOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { LocationFilter, emptyLocation, locationQuery, type LocationValue } from '../../components/LocationFilter'
import { useFetch } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import { compactMoney, exportCsv, money } from '../../lib/format'

interface ReconIssue {
  reference: string
  apartmentCode?: string
  periodName?: string
  expected: number
  actual: number
  difference: number
  detail: string
}

interface ReconCheck {
  key: string
  label: string
  severity: 'ERROR' | 'WARNING' | string
  count: number
  totalDifference: number
  items: ReconIssue[]
}

interface ReconSummary {
  invoiceCount: number
  invoiceTotal: number
  itemTotal: number
  totalDifference: number
  paidTotal: number
  outstanding: number
  unallocatedPaymentTotal: number
  issueCount: number
  status: 'OK' | 'WARNING' | 'ERROR' | string
  periodId?: number | null
  periodName?: string
}

interface ReconciliationResponse {
  summary: ReconSummary
  checks: ReconCheck[]
}

export function ReconciliationPage() {
  const { periods } = useUi()
  const [periodId, setPeriodId] = useState<number | null>(null)
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  useEffect(() => {
    if (periodId == null && periods.length) setPeriodId(periods[0].id)
  }, [periodId, periods])
  const params = locationQuery(location)
  if (periodId) params.set('billingPeriodId', String(periodId))
  const queryString = params.toString()
  const { data, loading, reload } = useFetch<ReconciliationResponse>(
    `/finance/reconciliation${queryString ? `?${queryString}` : ''}`,
    [periodId, location.buildingId, location.floorId, location.apartmentId],
  )

  const summary = data?.summary
  const checks = data?.checks ?? []

  const statusLabel = summary?.status === 'OK' ? 'Khớp' : summary?.status === 'WARNING' ? 'Cần xem' : 'Có lỗi'
  const statusTone = summary?.status === 'OK' ? 'green' : summary?.status === 'WARNING' ? 'amber' : 'red'

  const exportIssues = () => {
    const rows = checks.flatMap((check) =>
      check.items.map((item) => ({
        check: check.label,
        reference: item.reference,
        apartmentCode: item.apartmentCode ?? '',
        periodName: item.periodName ?? '',
        expected: item.expected,
        actual: item.actual,
        difference: item.difference,
        detail: item.detail,
      })),
    )
    exportCsv(
      `doi-soat-tai-chinh-${new Date().toISOString().slice(0, 10)}.csv`,
      rows as unknown as Record<string, unknown>[],
      [
        { key: 'check', label: 'Nội dung kiểm tra' },
        { key: 'reference', label: 'Tham chiếu' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'periodName', label: 'Kỳ' },
        { key: 'expected', label: 'Mong đợi', format: (value) => money(Number(value)) },
        { key: 'actual', label: 'Thực tế', format: (value) => money(Number(value)) },
        { key: 'difference', label: 'Chênh lệch', format: (value) => money(Number(value)) },
        { key: 'detail', label: 'Chi tiết' },
      ],
    )
  }

  return (
    <div>
      <PageHeader
        title="Đối soát tài chính"
        subtitle="Kế toán kiểm tra số học và liên kết giữa hóa đơn, dòng phí, chỉ số công tơ, phiếu thu và công nợ"
        actions={
          <Space wrap>
            <Select
              style={{ width: 180 }}
              placeholder="Chọn kỳ"
              value={periodId ?? undefined}
              onChange={(value) => setPeriodId(Number(value))}
              options={periods.map((period) => ({ label: period.name, value: period.id }))}
            />
            <Button icon={<ReloadOutlined />} onClick={reload}>Chạy lại</Button>
            <Button icon={<DownloadOutlined />} onClick={exportIssues} disabled={!checks.some((check) => check.count > 0)}>
              Xuất CSV
            </Button>
          </Space>
        }
      />

      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
      </div>

      <div className="bm-finance-kpis">
        <KpiCard
          label="Trạng thái số liệu"
          value={statusLabel}
          sub={summary ? `${summary.issueCount} vấn đề cần kiểm tra` : 'Chưa có dữ liệu'}
          icon={summary?.status === 'OK' ? <CheckCircleOutlined /> : <WarningOutlined />}
          tone={statusTone}
          loading={loading}
        />
        <KpiCard
          label="Chênh lệch hóa đơn vs chi tiết"
          value={compactMoney(summary?.totalDifference)}
          sub={summary ? `Hóa đơn ${compactMoney(summary.invoiceTotal)} · Dòng phí ${compactMoney(summary.itemTotal)}` : undefined}
          icon={<SafetyCertificateOutlined />}
          tone={(summary?.totalDifference ?? 0) !== 0 ? 'red' : 'green'}
          loading={loading}
        />
        <KpiCard
          label="Tiền thu chưa phân bổ"
          value={compactMoney(summary?.unallocatedPaymentTotal)}
          sub={`Đã thu xác nhận ${compactMoney(summary?.paidTotal)}`}
          icon={<WarningOutlined />}
          tone={(summary?.unallocatedPaymentTotal ?? 0) > 0 ? 'orange' : 'green'}
          loading={loading}
        />
        <KpiCard
          label="Công nợ còn lại"
          value={compactMoney(summary?.outstanding)}
          sub={`${summary?.invoiceCount ?? 0} hóa đơn đã phát hành`}
          icon={<SafetyCertificateOutlined />}
          tone="blue"
          loading={loading}
        />
      </div>

      <div className="bm-recon-checks">
        {checks.map((check) => (
          <Panel
            key={check.key}
            title={check.label}
            subtitle="Mong đợi / Thực tế / Chênh lệch"
            extra={
              check.count === 0 ? (
                <Tag color="success" style={{ marginInlineEnd: 0 }}>Khớp</Tag>
              ) : (
                <Space size={6} wrap>
                  <Tag color={check.severity === 'ERROR' ? 'error' : 'warning'} style={{ marginInlineEnd: 0 }}>
                    {check.count} vấn đề
                  </Tag>
                  <span style={{ fontSize: 11, color: 'var(--bm-muted)' }}>
                    Lệch {money(check.totalDifference)}
                  </span>
                </Space>
              )
            }
            noPadding
          >
            {check.count === 0 ? (
              <div className="bm-recon-ok">
                <CheckCircleOutlined /> Không phát hiện chênh lệch.
              </div>
            ) : (
              <DataTable<ReconIssue>
                rowKey={(record) => `${record.reference}|${record.detail}|${record.expected}|${record.actual}`}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Tham chiếu', dataIndex: 'reference', key: 'reference' },
                  { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode', render: (value: string) => value || '—' },
                  { title: 'Kỳ', dataIndex: 'periodName', key: 'periodName', render: (value: string) => value || '—' },
                  { title: 'Mong đợi', dataIndex: 'expected', key: 'expected', render: (value: number) => money(value) },
                  { title: 'Thực tế', dataIndex: 'actual', key: 'actual', render: (value: number) => money(value) },
                  {
                    title: 'Chênh lệch',
                    dataIndex: 'difference',
                    key: 'difference',
                    render: (value: number) => (
                      <span className={value !== 0 ? 'bm-recon-diff' : undefined}>{money(value)}</span>
                    ),
                  },
                  { title: 'Chi tiết', dataIndex: 'detail', key: 'detail' },
                ]}
                data={check.items}
              />
            )}
          </Panel>
        ))}
        {!loading && !checks.length ? (
          <Panel>
            <div className="bm-level-empty">Không có dữ liệu để đối soát trong phạm vi đang chọn.</div>
          </Panel>
        ) : null}
      </div>
    </div>
  )
}
