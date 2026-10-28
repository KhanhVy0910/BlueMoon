import { useNavigate } from 'react-router-dom'
import { Alert, Button, Spin, Tag } from 'antd'
import {
  BellOutlined,
  CreditCardOutlined,
  FileTextOutlined,
  PlusOutlined,
  ToolOutlined,
  WalletOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { KpiCard } from '../../components/KpiCard'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, dateTime, money, priorityColors, priorityLabels, statusLabels } from '../../lib/format'
import type { Invoice, MaintenanceRequest, Payment, ResidentHome } from '../../types'

export function ResidentHomePage() {
  const navigate = useNavigate()
  const { data, loading, error } = useFetch<ResidentHome>('/resident/home')

  if (error) return <Alert type="error" showIcon title={error} />
  if (loading || !data) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  const apartment = data.apartment
  const hour = new Date().getHours()
  const greeting = hour < 11 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'

  return (
    <>
      <PageHeader
        title={`${greeting}, ${data.resident.fullName}`}
        subtitle="Tổng quan căn hộ, hóa đơn và yêu cầu dịch vụ của bạn tại Blue Moon."
        actions={
          <>
            <Button icon={<PlusOutlined />} type="primary" onClick={() => navigate('/resident/requests')}>
              Gửi phản ánh
            </Button>
            <Button icon={<WalletOutlined />} onClick={() => navigate('/resident/invoices')}>
              Xem hóa đơn
            </Button>
          </>
        }
      />

      {apartment ? (
        <div className="bm-apartment-banner">
          <div>
            <div style={{ fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: 'rgba(255,255,255,.6)' }}>
              Căn hộ của tôi
            </div>
            <h2>Căn hộ {apartment.code}</h2>
            <p>
              {apartment.buildingName} · Tầng {apartment.floorNumber} · {apartment.type} · {apartment.area} m²
            </p>
          </div>
          <div className="bm-apartment-metrics">
            <div>
              <span>Tòa nhà</span>
              <strong>{apartment.buildingCode}</strong>
            </div>
            <div>
              <span>Số cư dân</span>
              <strong>{apartment.residentCount ?? 1}</strong>
            </div>
            <div>
              <span>Trạng thái</span>
              <strong>{statusLabels[apartment.status] ?? apartment.status}</strong>
            </div>
            <div>
              <span>Công nợ</span>
              <strong>{compactMoney(data.totalDue)}</strong>
            </div>
          </div>
        </div>
      ) : null}

      <div className="bm-grid bm-grid-4" style={{ marginTop: 14 }}>
        <KpiCard
          label="Tổng tiền cần thanh toán"
          value={compactMoney(data.totalDue)}
          sub="Bao gồm các hóa đơn chưa tất toán"
          icon={<WalletOutlined />}
          tone={data.totalDue > 0 ? 'red' : 'green'}
          onClick={() => navigate('/resident/invoices')}
        />
        <KpiCard
          label="Hóa đơn chưa thanh toán"
          value={data.unpaidInvoices}
          sub="Cần kiểm tra và thanh toán"
          icon={<FileTextOutlined />}
          tone="amber"
          onClick={() => navigate('/resident/invoices')}
        />
        <KpiCard
          label="Yêu cầu đang xử lý"
          value={data.processingRequests}
          sub="Phản ánh đã gửi tới ban quản lý"
          icon={<ToolOutlined />}
          tone="blue"
          onClick={() => navigate('/resident/requests')}
        />
        <KpiCard
          label="Thông báo chưa đọc"
          value={data.unreadAnnouncements}
          sub="Thông báo mới từ chung cư"
          icon={<BellOutlined />}
          tone="teal"
          onClick={() => navigate('/resident/announcements')}
        />
      </div>

      <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
        <Panel
          title="Hóa đơn gần nhất"
          subtitle={data.latestInvoice ? data.latestInvoice.periodName : 'Chưa có hóa đơn'}
          extra={
            <Button type="link" size="small" onClick={() => navigate('/resident/invoices')}>
              Xem tất cả
            </Button>
          }
        >
          {data.latestInvoice ? (
            <div className="bm-stack">
              <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{data.latestInvoice.code}</div>
                  <div className="bm-small bm-muted">
                    Hạn thanh toán: {date(data.latestInvoice.dueDate)} · {data.latestInvoice.periodName}
                  </div>
                </div>
                <StatusTag status={data.latestInvoice.status} />
              </div>
              <div className="bm-grid bm-grid-3">
                <div className="bm-note">
                  <div className="bm-small bm-muted">Tổng hóa đơn</div>
                  <strong>{money(data.latestInvoice.totalAmount)}</strong>
                </div>
                <div className="bm-note">
                  <div className="bm-small bm-muted">Đã thanh toán</div>
                  <strong style={{ color: '#18A66A' }}>{money(data.latestInvoice.paidAmount)}</strong>
                </div>
                <div className="bm-note">
                  <div className="bm-small bm-muted">Còn nợ</div>
                  <strong style={{ color: '#E45151' }}>{money(data.latestInvoice.debt)}</strong>
                </div>
              </div>
              <div className="bm-inline" style={{ justifyContent: 'flex-end' }}>
                <Button onClick={() => navigate(`/resident/invoices/${data.latestInvoice?.id}`)}>Xem chi tiết</Button>
                {data.latestInvoice.debt > 0 ? (
                  <Button
                    type="primary"
                    icon={<CreditCardOutlined />}
                    onClick={() => navigate(`/resident/invoices/${data.latestInvoice?.id}`)}
                  >
                    Thanh toán
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="bm-muted bm-small">Chưa có hóa đơn nào.</div>
          )}
        </Panel>

        <Panel
          title="Thông báo mới"
          subtitle="Thông báo dành cho căn hộ của bạn"
          extra={
            <Button type="link" size="small" onClick={() => navigate('/resident/announcements')}>
              Xem tất cả
            </Button>
          }
        >
          <div className="bm-stack">
            {data.announcementList.map((item) => (
              <div key={item.id} className="bm-notification-item">
                <div
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    marginTop: 5,
                    flex: '0 0 auto',
                    background: item.read ? '#D7DBE1' : '#F46B35',
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{item.title}</div>
                  <div className="bm-small bm-muted">{dateTime(item.publishedAt)}</div>
                  <Tag color={priorityColors[item.priority]} style={{ marginTop: 4, fontSize: 9.5 }}>
                    {priorityLabels[item.priority]}
                  </Tag>
                </div>
              </div>
            ))}
            {!data.announcementList.length ? <div className="bm-muted bm-small">Chưa có thông báo mới.</div> : null}
          </div>
        </Panel>
      </div>

      <div className="bm-grid bm-grid-2" style={{ marginTop: 14 }}>
        <Panel
          title="Yêu cầu gần đây"
          subtitle="Theo dõi tiến độ phản ánh đã gửi"
          extra={
            <Button type="link" size="small" onClick={() => navigate('/resident/requests')}>
              Xem tất cả
            </Button>
          }
          noPadding
        >
          <DataTable<MaintenanceRequest>
            columns={[
              { title: 'Mã', dataIndex: 'code', width: 110 },
              { title: 'Tiêu đề', dataIndex: 'title', width: 220, ellipsis: true },
              { title: 'Ngày gửi', dataIndex: 'createdAt', width: 140, render: (value) => date(value) },
              { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
            ]}
            data={data.requestList}
            pagination={false}
            onRow={(record) => ({ onClick: () => navigate(`/resident/requests/${record.id}`) })}
            emptyText="Bạn chưa gửi yêu cầu nào"
          />
        </Panel>

        <Panel
          title="Lịch sử thanh toán"
          subtitle="Các giao dịch thanh toán gần nhất"
          extra={
            <Button type="link" size="small" onClick={() => navigate('/resident/payments')}>
              Xem tất cả
            </Button>
          }
          noPadding
        >
          <DataTable<Payment>
            columns={[
              { title: 'Mã giao dịch', dataIndex: 'code', width: 150 },
              { title: 'Hóa đơn', dataIndex: 'invoiceCode', width: 150 },
              { title: 'Số tiền', dataIndex: 'amount', width: 120, align: 'right', render: (value) => money(value) },
              { title: 'Thời gian', dataIndex: 'paidAt', width: 140, render: (value) => dateTime(value) },
            ]}
            data={data.paymentList}
            pagination={false}
            onRow={(record) => ({ onClick: () => navigate(`/resident/invoices/${record.invoiceId}`) })}
            emptyText="Chưa có giao dịch"
          />
        </Panel>
      </div>
    </>
  )
}
