import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Select, Spin, Tag } from 'antd'
import {
  ApartmentOutlined,
  ArrowUpOutlined,
  DownloadOutlined,
  FileTextOutlined,
  TeamOutlined,
  WalletOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { KpiCard } from '../../components/KpiCard'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { DonutChart, RevenueCostChart, CHART_COLORS } from '../../components/Charts'
import { useFetch } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import {
  compactMoney,
  dateTime,
  exportCsv,
  number,
  priorityColors,
  priorityLabels,
  statusLabels,
} from '../../lib/format'
import type { DashboardData } from '../../types'

export function DashboardPage() {
  const navigate = useNavigate()
  const { buildingId, setBuildingId, buildings } = useUi()
  const url = `/dashboard${buildingId ? `?buildingId=${buildingId}` : ''}`
  const { data, loading, error } = useFetch<DashboardData>(url, [buildingId])

  const collectedTrend = useMemo(() => {
    if (!data) return 0
    if (!data.previousCollected) return 0
    return ((data.collectedThisMonth - data.previousCollected) / data.previousCollected) * 100
  }, [data])

  const donutData = (data?.debtByBuilding ?? []).map((item, index) => ({
    name: `Tòa ${item.code}`,
    value: Number(item.debt),
    color: CHART_COLORS[index % CHART_COLORS.length],
  }))

  const exportReport = () => {
    if (!data) return
    exportCsv(
      `bao-cao-tong-quan-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { chiTieu: 'Tổng số căn hộ', giaTri: data.totalApartments },
        { chiTieu: 'Căn hộ đang sử dụng', giaTri: data.occupiedApartments },
        { chiTieu: 'Tổng số cư dân', giaTri: data.totalResidents },
        { chiTieu: 'Đã thu trong tháng', giaTri: data.collectedThisMonth },
        { chiTieu: 'Công nợ hiện tại', giaTri: data.totalDebt },
        ...data.monthly.map((item) => ({
          chiTieu: `${item.label} - doanh thu / chi phí`,
          giaTri: `${item.revenue} / ${item.cost}`,
        })),
      ],
      [
        { key: 'chiTieu', label: 'Chỉ tiêu' },
        { key: 'giaTri', label: 'Giá trị' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Tổng quan"
        subtitle="Tổng hợp tình hình vận hành chung cư Blue Moon theo thời gian thực."
        actions={
          <>
            <Select
              value={buildingId ?? 'ALL'}
              onChange={(value) => setBuildingId(value === 'ALL' ? null : Number(value))}
              style={{ width: 158 }}
              options={[
                { label: 'Tất cả tòa nhà', value: 'ALL' },
                ...buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
              ]}
            />
            <Button icon={<DownloadOutlined />} onClick={exportReport} disabled={!data}>
              Xuất báo cáo
            </Button>
          </>
        }
      />

      {error ? <Alert type="error" showIcon title={error} style={{ marginBottom: 14 }} /> : null}

      <Spin spinning={loading}>
        <div className="bm-grid bm-grid-4">
          <KpiCard
            label="Tổng số căn hộ"
            value={data ? number(data.totalApartments) : '—'}
            sub={data ? `${number(data.occupiedApartments)} căn đang sử dụng · ${number(data.vacantApartments)} căn trống` : ''}
            icon={<ApartmentOutlined />}
            tone="teal"
            trend={data ? `${data.occupancyRate}% lấp đầy` : undefined}
            onClick={() => navigate('/admin/apartments')}
          />
          <KpiCard
            label="Tổng số cư dân"
            value={data ? number(data.totalResidents) : '—'}
            sub="Cư dân đang cư trú"
            icon={<TeamOutlined />}
            tone="blue"
            onClick={() => navigate('/admin/residents')}
          />
          <KpiCard
            label="Đã thu trong tháng"
            value={data ? compactMoney(data.collectedThisMonth) : '—'}
            sub={
              data
                ? collectedTrend >= 0
                  ? `Tăng ${collectedTrend.toFixed(1)}% so với tháng trước`
                  : `Giảm ${Math.abs(collectedTrend).toFixed(1)}% so với tháng trước`
                : ''
            }
            icon={<WalletOutlined />}
            tone="orange"
            spark={data?.revenueSeries ?? []}
            onClick={() => navigate('/admin/payments')}
          />
          <KpiCard
            label="Công nợ hiện tại"
            value={data ? compactMoney(data.totalDebt) : '—'}
            sub="Số tiền chưa thanh toán"
            icon={<FileTextOutlined />}
            tone={data && data.totalDebt > 500_000_000 ? 'red' : 'amber'}
            trend={data ? `${number(data.openRequests)} yêu cầu mở` : undefined}
            onClick={() => navigate('/admin/finance/debts')}
          />
        </div>

        <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
          <Panel
            title="Doanh thu - Chi phí"
            subtitle="Sáu tháng gần nhất · đơn vị: VND"
            extra={
              <span className="bm-small bm-muted">
                <ArrowUpOutlined style={{ color: '#18A66A' }} /> {data ? compactMoney(data.collectedThisMonth) : '—'} thu tháng này
              </span>
            }
          >
            {data ? <RevenueCostChart data={data.monthly} /> : <div style={{ height: 272 }} />}
            <div className="bm-chart-summary">
              <div>
                <span>Tổng doanh thu 6 tháng</span>
                <strong>{compactMoney(data?.monthly.reduce((sum, item) => sum + item.revenue, 0))}</strong>
              </div>
              <div>
                <span>Tổng chi phí 6 tháng</span>
                <strong>{compactMoney(data?.monthly.reduce((sum, item) => sum + item.cost, 0))}</strong>
              </div>
              <div>
                <span>Chênh lệch thu chi</span>
                <strong style={{ color: '#18A66A' }}>
                  {compactMoney(
                    (data?.monthly.reduce((sum, item) => sum + item.revenue, 0) ?? 0) -
                      (data?.monthly.reduce((sum, item) => sum + item.cost, 0) ?? 0),
                  )}
                </strong>
              </div>
            </div>
          </Panel>

          <Panel
            title="Yêu cầu sửa chữa gần đây"
            subtitle="Các yêu cầu mới nhất từ cư dân"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/admin/requests')}>
                Xem tất cả
              </Button>
            }
            noPadding
          >
            <DataTable
              columns={[
                {
                  title: 'Mã',
                  dataIndex: 'code',
                  width: 110,
                  render: (value: string) => <span className="bm-link">{value}</span>,
                },
                { title: 'Sự cố', dataIndex: 'title', ellipsis: true, width: 180 },
                { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 80 },
                {
                  title: 'Phụ trách',
                  dataIndex: 'assignedTo',
                  width: 130,
                  render: (value: string) => value || <span className="bm-muted">Chưa giao</span>,
                },
                {
                  title: 'Trạng thái',
                  dataIndex: 'status',
                  width: 120,
                  render: (value: string) => <StatusTag status={value} />,
                },
              ]}
              data={data?.recentRequests ?? []}
              loading={loading}
              pagination={false}
              scrollX={false}
              onRow={(record) => ({ onClick: () => navigate(`/admin/requests/${record.id}`) })}
              emptyText="Chưa có yêu cầu nào"
            />
          </Panel>
        </div>

        <div className="bm-grid bm-grid-2" style={{ marginTop: 14 }}>
          <Panel
            title="Thông báo mới nhất"
            subtitle="Thông báo đang hiển thị tới cư dân"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/admin/announcements')}>
                Tạo thông báo
              </Button>
            }
          >
            <div className="bm-stack">
              {(data?.announcements ?? []).map((item) => (
                <div key={item.id} className="bm-notification-item">
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      flex: '0 0 auto',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: item.priority === 'URGENT' ? '#FDEDED' : item.priority === 'HIGH' ? '#FEF5E7' : '#E5F4F4',
                      color: item.priority === 'URGENT' ? '#E45151' : item.priority === 'HIGH' ? '#D88A12' : '#0F5964',
                      fontSize: 15,
                    }}
                  >
                    <FileTextOutlined />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{item.title}</span>
                      <Tag color={priorityColors[item.priority]} style={{ marginInlineEnd: 0, fontSize: 9.5 }}>
                        {priorityLabels[item.priority]}
                      </Tag>
                    </div>
                    <div style={{ fontSize: 10.5, color: '#7C8492', marginTop: 3 }}>
                      {item.targetType === 'ALL' ? 'Toàn chung cư' : `Tòa ${item.targetValue}`} · {dateTime(item.publishedAt)}
                    </div>
                  </div>
                </div>
              ))}
              {!data?.announcements?.length ? (
                <div className="bm-muted bm-small" style={{ padding: 18, textAlign: 'center' }}>
                  Chưa có thông báo nào được đăng
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel title="Công nợ theo tòa nhà" subtitle="Phân bổ công nợ hiện tại" extra={<span className="bm-small bm-muted">Nhấn để xem chi tiết</span>}>
            <DonutChart data={donutData} total={data?.totalDebt ?? 0} centerLabel="Tổng công nợ" />
            <div className="bm-stack" style={{ marginTop: 8 }}>
              {(data?.debtByBuilding ?? []).map((item, index) => (
                <div
                  key={item.id}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                  onClick={() => navigate(`/admin/finance/debts?buildingId=${item.id}`)}
                >
                  <span style={{ fontSize: 11.5 }}>
                    <span
                      className="bm-legend-dot"
                      style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                    />
                    {item.name}
                  </span>
                  <span style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <span className="bm-small bm-muted">{item.percent}%</span>
                    <span className="bm-money" style={{ fontSize: 11.5 }}>
                      {compactMoney(item.debt)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div style={{ marginTop: 14 }}>
          <Panel
            title="Các việc cần xử lý"
            subtitle="Ưu tiên theo mức độ ảnh hưởng tới vận hành và cư dân"
            extra={<span className="bm-small bm-muted">{data?.tasks.length ?? 0} việc cần chú ý</span>}
            noPadding
          >
            {(data?.tasks ?? []).map((task, index) => (
              <div className="bm-task" key={`${task.title}-${index}`}>
                <div
                  className="bm-task-bar"
                  style={{
                    background:
                      task.priority === 'URGENT' ? '#E45151' : task.priority === 'HIGH' ? '#F3A62D' : '#3986E8',
                  }}
                />
                <div className="bm-task-content">
                  <div className="bm-task-title">{task.title}</div>
                  <div className="bm-task-subject">{task.subject}</div>
                </div>
                <div className="bm-task-meta">
                  <Tag color={priorityColors[task.priority]} style={{ marginInlineEnd: 0 }}>
                    {priorityLabels[task.priority] ?? task.priority}
                  </Tag>
                  <span>{task.due}</span>
                  <Button size="small" onClick={() => navigate(task.link)}>
                    Xử lý
                  </Button>
                </div>
              </div>
            ))}
            {!data?.tasks?.length ? (
              <div className="bm-muted bm-small" style={{ padding: 26, textAlign: 'center' }}>
                Không có việc nào cần xử lý ngay. Hệ thống đang vận hành ổn định.
              </div>
            ) : null}
          </Panel>
        </div>
      </Spin>
    </>
  )
}
