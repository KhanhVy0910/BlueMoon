import { useMemo, useState } from 'react'
import { Alert, Button, Empty, Select, Spin } from 'antd'
import { DownloadOutlined, FilePdfOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { KpiCard } from '../../components/KpiCard'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { ReportChart } from '../../components/Charts'
import { useUi } from '../../context/UiContext'
import { useFetch } from '../../lib/hooks'
import { compactMoney, compactNumber, exportCsv, number as fmtNumber } from '../../lib/format'
import type { ReportData } from '../../types'

const reportGroups = [
  {
    label: 'Tài chính',
    options: [
      { label: 'Thu phí theo tháng', value: 'revenue' },
      { label: 'Công nợ', value: 'debt' },
      { label: 'Giao dịch thanh toán', value: 'payments' },
      { label: 'Chi phí bảo trì', value: 'maintenance-cost' },
    ],
  },
  {
    label: 'Căn hộ và cư dân',
    options: [
      { label: 'Tỷ lệ sử dụng căn hộ', value: 'occupancy' },
      { label: 'Cư dân theo tòa nhà', value: 'residents' },
    ],
  },
  {
    label: 'Vận hành',
    options: [
      { label: 'Yêu cầu sửa chữa', value: 'requests' },
      { label: 'Bảo trì tài sản', value: 'maintenance' },
      { label: 'Phương tiện', value: 'vehicles' },
    ],
  },
]

const formatByType = (value: unknown, type: string) => {
  if (value === null || value === undefined) return '—'
  if (type === 'currency') return compactMoney(Number(value))
  if (type === 'percent') return `${Number(value).toFixed(1).replace('.', ',')}%`
  if (type === 'number') return fmtNumber(Number(value))
  if (type === 'date') return value ? new Date(String(value)).toLocaleDateString('vi-VN') : '—'
  if (type === 'datetime') return value ? new Date(String(value)).toLocaleString('vi-VN') : '—'
  return String(value)
}

export function ReportsPage() {
  const { buildingId, setBuildingId, buildings, periodId, setPeriodId, periods } = useUi()
  const [type, setType] = useState('revenue')
  const query = new URLSearchParams({ type })
  if (buildingId) query.set('buildingId', String(buildingId))
  if (periodId) query.set('periodId', String(periodId))
  const { data, loading, error } = useFetch<ReportData>(`/reports?${query.toString()}`, [type, buildingId, periodId])

  const columns = useMemo(
    () =>
      (data?.columns ?? []).map((column) => ({
        title: column.label,
        dataIndex: column.key,
        key: column.key,
        render: (value: unknown) => formatByType(value, column.type),
        align: (['number', 'currency', 'percent'].includes(column.type) ? 'right' : 'left') as 'right' | 'left',
      })),
    [data],
  )

  const exportData = () => {
    if (!data) return
    exportCsv(
      `bao-cao-${type}.csv`,
      data.rows,
      data.columns.map((column) => ({
        key: column.key,
        label: column.label,
        format: (value) => formatByType(value, column.type),
      })),
    )
  }

  return (
    <>
      <PageHeader
        title="Báo cáo"
        subtitle="Tổng hợp số liệu vận hành, tài chính và cư dân theo bộ lọc hiện tại."
        actions={
          <>
            <Button icon={<DownloadOutlined />} onClick={exportData} disabled={!data}>
              Xuất Excel/CSV
            </Button>
            <Button icon={<FilePdfOutlined />} onClick={() => window.print()} disabled={!data}>
              In / PDF
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar" style={{ marginBottom: 0 }}>
          <Select
            style={{ width: 240 }}
            value={type}
            onChange={setType}
            options={reportGroups}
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
            style={{ width: 160 }}
            placeholder="Kỳ báo cáo"
            value={periodId ?? undefined}
            onChange={(value) => setPeriodId(value ?? null)}
            options={periods.map((item) => ({ label: item.name, value: item.id }))}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">Bộ lọc áp dụng đồng thời cho KPI, biểu đồ và bảng</span>
        </div>
      </Panel>

      {error ? <Alert type="error" showIcon title={error} style={{ marginTop: 14 }} /> : null}

      <Spin spinning={loading}>
        <div style={{ marginTop: 14 }}>
          <h2 style={{ fontSize: 18, margin: '0 0 12px', fontWeight: 700 }}>{data?.title ?? 'Báo cáo'}</h2>
          <div className="bm-grid bm-grid-4">
            {(data?.kpis ?? []).map((item) => (
              <KpiCard
                key={item.label}
                label={item.label}
                value={
                  item.type === 'currency'
                    ? compactMoney(Number(item.value))
                    : item.type === 'percent'
                      ? `${Number(item.value).toFixed(1)}%`
                      : fmtNumber(Number(item.value))
                }
                icon={<DownloadOutlined />}
                tone="teal"
              />
            ))}
          </div>
        </div>

        <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
          <Panel title="Biểu đồ tổng hợp" subtitle="Đơn vị và khoảng thời gian theo bộ lọc">
            {data && data.chart.labels.length ? (
              <ReportChart
                labels={data.chart.labels}
                series={data.chart.series}
                moneyFormat={data.kpis.some((item) => item.type === 'currency')}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có dữ liệu biểu đồ" />
            )}
          </Panel>
          <Panel title="Thông tin báo cáo" subtitle="Tóm tắt bộ lọc và ghi chú">
            <div className="bm-stack">
              <div className="bm-note">
                Báo cáo được tổng hợp từ dữ liệu hiện tại của hệ thống Blue Moon. Khi xuất tệp, dữ liệu tương ứng với
                bộ lọc đang chọn.
              </div>
              <div className="bm-note">
                Tòa nhà: <strong>{buildingId ? buildings.find((item) => item.id === buildingId)?.name : 'Tất cả'}</strong>
                <br />
                Kỳ: <strong>{periodId ? periods.find((item) => item.id === periodId)?.name : 'Tất cả các kỳ'}</strong>
                <br />
                Số dòng dữ liệu: <strong>{fmtNumber(data?.rows.length ?? 0)}</strong>
              </div>
              <div className="bm-note">
                Tổng hợp nhanh: {data?.kpis.map((item) => `${item.label}: ${formatByType(item.value, item.type)}`).join(' · ')}
              </div>
            </div>
          </Panel>
        </div>

        <div style={{ marginTop: 14 }}>
          <Panel title="Bảng số liệu chi tiết" subtitle={`${data?.rows.length ?? 0} dòng dữ liệu`} noPadding>
            <DataTable
              columns={columns}
              data={(data?.rows ?? []) as Record<string, unknown>[]}
              loading={loading}
              rowKey={(record) => JSON.stringify(record)}
              emptyText="Không có dữ liệu phù hợp với bộ lọc"
            />
          </Panel>
        </div>
      </Spin>
    </>
  )
}
