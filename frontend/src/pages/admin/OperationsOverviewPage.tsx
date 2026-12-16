import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Space } from 'antd'
import {
  CarOutlined,
  IdcardOutlined,
  ReloadOutlined,
  ToolOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { DonutChart, ProgressBar, ReportChart } from '../../components/Charts'
import { useFetch } from '../../lib/hooks'
import { dateTime, maintenanceCategoryLabels, vehicleTypeLabels } from '../../lib/format'
import type { AccessCard, MaintenanceRequest, Vehicle, VehicleRegistration } from '../../types'

export function OperationsOverviewPage() {
  const navigate = useNavigate()
  const { data: maintenance, loading: maintenanceLoading, reload: reloadMaintenance } =
    useFetch<MaintenanceRequest[]>('/maintenance')
  const { data: vehicles, loading: vehicleLoading, reload: reloadVehicles } = useFetch<Vehicle[]>('/vehicles')
  const { data: pendingVehicles, reload: reloadPending } = useFetch<VehicleRegistration[]>(
    '/vehicle-registrations?status=PENDING',
  )
  const { data: cards, loading: cardsLoading, reload: reloadCards } = useFetch<AccessCard[]>('/access-cards')

  const maintenanceStats = useMemo(() => {
    const list = maintenance ?? []
    return {
      pending: list.filter((item) => item.status === 'PENDING').length,
      inProgress: list.filter((item) => item.status === 'IN_PROGRESS').length,
    }
  }, [maintenance])

  const recentVehicles = useMemo(() => (vehicles ?? []).slice(0, 6), [vehicles])
  const activeCards = useMemo(
    () => (cards ?? []).filter((item) => item.status === 'ACTIVE').length,
    [cards],
  )
  const recentMaintenance = useMemo(
    () =>
      [...(maintenance ?? [])]
        .filter((item) => item.status !== 'COMPLETED' && item.status !== 'CANCELLED')
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
        .slice(0, 8),
    [maintenance],
  )

  const maintenanceStatsFull = useMemo(() => {
    const list = maintenance ?? []
    return {
      total: list.length,
      completed: list.filter((item) => item.status === 'COMPLETED').length,
      pending: list.filter((item) => item.status === 'PENDING').length,
      inProgress: list.filter((item) => item.status === 'IN_PROGRESS').length,
      cancelled: list.filter((item) => item.status === 'CANCELLED').length,
    }
  }, [maintenance])

  const maintenanceStatusData = useMemo(
    () =>
      [
        { name: 'Chờ xử lý', value: maintenanceStatsFull.pending, color: '#F1A45C' },
        { name: 'Đang xử lý', value: maintenanceStatsFull.inProgress, color: '#5299E8' },
        { name: 'Hoàn thành', value: maintenanceStatsFull.completed, color: '#24B47E' },
        { name: 'Đã hủy', value: maintenanceStatsFull.cancelled, color: '#A0A3B1' },
      ].filter((item) => item.value > 0),
    [maintenanceStatsFull],
  )

  const maintenanceByCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of maintenance ?? []) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1)
    }
    const entries = Array.from(map.entries()).sort((a, b) => b[1] - a[1])
    return {
      labels: entries.map(([category]) => maintenanceCategoryLabels[category] ?? category),
      values: entries.map(([, count]) => count),
    }
  }, [maintenance])

  const maintenanceCompletionRate = maintenanceStatsFull.total
    ? (maintenanceStatsFull.completed / maintenanceStatsFull.total) * 100
    : 0
  const vehicleCardCount = (vehicles ?? []).filter((item) => item.cardCode).length
  const vehicleCardRate = vehicles?.length ? (vehicleCardCount / vehicles.length) * 100 : 0

  return (
    <div>
      <PageHeader
        title="Tổng quan vận hành"
        subtitle="Bảo trì, phương tiện và thẻ ra vào trong một màn hình"
        actions={
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                reloadMaintenance()
                reloadVehicles()
                reloadPending()
                reloadCards()
              }}
            >
              Làm mới
            </Button>
            <Button type="primary" icon={<ToolOutlined />} onClick={() => navigate('/admin/maintenance')}>
              Xử lý bảo trì
            </Button>
          </Space>
        }
      />

      <div className="bm-finance-kpis">
        <KpiCard
          label="Bảo trì chờ nhận"
          value={maintenanceStats.pending}
          sub="Yêu cầu mới từ cư dân"
          icon={<WarningOutlined />}
          tone="orange"
          loading={maintenanceLoading}
          onClick={() => navigate('/admin/maintenance')}
        />
        <KpiCard
          label="Đang xử lý"
          value={maintenanceStats.inProgress}
          sub="Cần theo dõi tiến độ"
          icon={<ToolOutlined />}
          tone="amber"
          loading={maintenanceLoading}
          onClick={() => navigate('/admin/maintenance')}
        />
        <KpiCard
          label="Phương tiện"
          value={vehicles?.length ?? 0}
          sub={`${pendingVehicles?.length ?? 0} yêu cầu đăng ký xe chờ duyệt`}
          icon={<CarOutlined />}
          tone="blue"
          loading={vehicleLoading}
          onClick={() => navigate('/admin/vehicles')}
        />
        <KpiCard
          label="Thẻ đang sử dụng"
          value={activeCards}
          sub="Thẻ thang máy và gửi xe"
          icon={<IdcardOutlined />}
          tone="green"
          loading={cardsLoading}
          onClick={() => navigate('/admin/access-cards')}
        />
      </div>

      <div className="bm-finance-split">
        <Panel title="Bảo trì theo loại sự cố" subtitle="Số lượng yêu cầu theo từng loại" className="bm-chart-card">
          {maintenanceByCategory.labels.length ? (
            <ReportChart
              labels={maintenanceByCategory.labels}
              series={[{ name: 'Yêu cầu', data: maintenanceByCategory.values }]}
              height={260}
              moneyFormat={false}
            />
          ) : (
            <div className="bm-finance-empty">Chưa có yêu cầu bảo trì.</div>
          )}
        </Panel>
        <Panel title="Trạng thái bảo trì" subtitle="Cơ cấu yêu cầu theo trạng thái" className="bm-chart-card">
          {maintenanceStatusData.length ? (
            <DonutChart data={maintenanceStatusData} centerLabel="Yêu cầu" moneyFormat={false} height={260} />
          ) : (
            <div className="bm-finance-empty">Chưa có yêu cầu bảo trì.</div>
          )}
        </Panel>
      </div>

      <Panel title="Tiến độ vận hành" subtitle="Tỷ lệ hoàn thành bảo trì và cấp thẻ gửi xe">
        <div className="bm-progress-list">
          <ProgressBar label="Hoàn thành bảo trì" percent={maintenanceCompletionRate} color="#24B47E" />
          <ProgressBar label="Xe đã có thẻ gửi xe" percent={vehicleCardRate} color="#4F2AE8" />
        </div>
      </Panel>

      <div className="bm-finance-split">
        <Panel
          title="Yêu cầu bảo trì cần xử lý"
          subtitle="Sắp xếp theo thời điểm gửi"
          noPadding
          extra={
            <Button type="link" size="small" onClick={() => navigate('/admin/maintenance')}>
              Xem tất cả
            </Button>
          }
        >
          <DataTable<MaintenanceRequest>
            columns={[
              { title: 'Tiêu đề', dataIndex: 'title', key: 'title' },
              { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
              { title: 'Vị trí', dataIndex: 'locationText', key: 'locationText' },
              { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (value: string) => <StatusTag status={value} /> },
              { title: 'Gửi lúc', dataIndex: 'createdAt', key: 'createdAt', render: (value: string) => dateTime(value) },
            ]}
            data={recentMaintenance}
            loading={maintenanceLoading}
            pagination={false}
            emptyText="Không có yêu cầu đang mở"
          />
        </Panel>

        <Panel
          title="Phương tiện gần đây"
          subtitle="Tất cả xe và thẻ xe đã cấp"
          noPadding
          extra={
            <Button type="link" size="small" onClick={() => navigate('/admin/vehicles')}>
              Quản lý
            </Button>
          }
        >
          {recentVehicles.length ? (
            <div className="bm-operation-list">
              {recentVehicles.map((item) => (
                <div className="bm-operation-row" key={item.id}>
                  <div>
                    <div className="bm-operation-title">
                      {item.licensePlate} · {vehicleTypeLabels[item.vehicleType] ?? item.vehicleType}
                    </div>
                    <div className="bm-operation-meta">
                      {item.apartmentCode ? `Căn ${item.apartmentCode}` : 'Chưa gắn căn hộ'}
                      {item.residentName ? ` · ${item.residentName}` : ''}
                      {item.cardCode ? ` · Thẻ ${item.cardCode}` : ' · Chưa cấp thẻ'}
                    </div>
                  </div>
                  <StatusTag status={item.registrationStatus ?? 'PENDING'} />
                </div>
              ))}
            </div>
          ) : (
            <div className="bm-finance-empty">Chưa có phương tiện nào.</div>
          )}
        </Panel>
      </div>

      <Panel title="Lối tắt vận hành" subtitle="Các thao tác thường dùng">
        <div className="bm-finance-shortcuts">
          <button type="button" onClick={() => navigate('/admin/maintenance')}>
            <ToolOutlined />
            <span>Xử lý bảo trì</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/vehicles')}>
            <CarOutlined />
            <span>Quản lý phương tiện</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/access-cards')}>
            <IdcardOutlined />
            <span>Quản lý thẻ</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/access-cards')}>
            <IdcardOutlined />
            <span>Phân thẻ cho cư dân</span>
          </button>
        </div>
      </Panel>
    </div>
  )
}
