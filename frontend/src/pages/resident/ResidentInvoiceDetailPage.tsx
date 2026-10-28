import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Modal, Spin } from 'antd'
import { ArrowLeftOutlined, BankOutlined, PrinterOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { date, dateTime, methodLabels, money } from '../../lib/format'
import type { Invoice, InvoiceItem, Payment } from '../../types'

type Detail = Invoice & {
  items?: InvoiceItem[]
  paymentList?: Payment[]
}

export function ResidentInvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, loading, error } = useFetch<Detail>(id ? `/resident/invoices/${id}` : null)
  const [guideOpen, setGuideOpen] = useState(false)

  if (error) return <Alert type="error" showIcon title={error} />
  if (loading || !data) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={`Hóa đơn ${data.code}`}
        subtitle={`${data.periodName} · Hạn thanh toán ${date(data.dueDate)}`}
        actions={
          <>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/resident/invoices')}>
              Quay lại
            </Button>
            <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
              Tải / In hóa đơn
            </Button>
            {data.debt > 0 ? (
              <Button type="primary" icon={<BankOutlined />} onClick={() => setGuideOpen(true)}>
                Hướng dẫn thanh toán
              </Button>
            ) : null}
          </>
        }
      />

      <Panel>
        <div className="bm-detail-hero" style={{ padding: 16 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{data.code}</div>
            <div className="bm-small bm-muted">
              Căn hộ {data.apartmentCode} · {data.periodName}
            </div>
          </div>
          <StatusTag status={data.status} />
        </div>
        <div className="bm-meta-grid">
          <div className="bm-meta-item">
            <span>Tổng hóa đơn</span>
            <strong>{money(data.totalAmount)}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Đã thanh toán</span>
            <strong style={{ color: '#18A66A' }}>{money(data.paidAmount)}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Còn nợ</span>
            <strong style={{ color: data.debt > 0 ? '#E45151' : '#18A66A' }}>{money(data.debt)}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Ngày phát hành</span>
            <strong>{date(data.issuedAt)}</strong>
          </div>
        </div>
      </Panel>

      <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
        <Panel title="Chi tiết khoản phí" subtitle="Các khoản thu trong kỳ" noPadding>
          <DataTable<InvoiceItem>
            columns={[
              { title: 'Khoản phí', dataIndex: 'description', width: 360 },
              { title: 'Số lượng', dataIndex: 'quantity', width: 100, align: 'right' },
              { title: 'Đơn giá', dataIndex: 'unitPrice', width: 130, align: 'right', render: (value) => money(value) },
              { title: 'Thành tiền', dataIndex: 'amount', width: 150, align: 'right', render: (value) => money(value) },
            ]}
            data={data.items ?? []}
            rowKey={(record) => String(record.id ?? record.description)}
            pagination={false}
            scrollX={false}
          />
          <div style={{ padding: '12px 16px', borderTop: '1px solid #F0F2F5', textAlign: 'right' }}>
            <span className="bm-small bm-muted">Tổng cộng: </span>
            <strong style={{ fontSize: 16 }}>{money(data.totalAmount)}</strong>
          </div>
        </Panel>

        <Panel title="Lịch sử thanh toán" subtitle="Các giao dịch đã ghi nhận" noPadding>
          <DataTable<Payment>
            columns={[
              { title: 'Mã giao dịch', dataIndex: 'code', width: 150 },
              { title: 'Số tiền', dataIndex: 'amount', width: 120, align: 'right', render: (value) => money(value) },
              { title: 'Phương thức', dataIndex: 'method', width: 120, render: (value) => methodLabels[value] ?? value },
              { title: 'Thời gian', dataIndex: 'paidAt', width: 140, render: (value) => dateTime(value) },
            ]}
            data={data.paymentList ?? []}
            pagination={false}
            scrollX={false}
            emptyText="Chưa có thanh toán"
          />
          <div style={{ padding: 16 }}>
            <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
              <span className="bm-small bm-muted">Số dư còn nợ</span>
              <strong style={{ color: data.debt > 0 ? '#E45151' : '#18A66A' }}>{money(data.debt)}</strong>
            </div>
          </div>
        </Panel>
      </div>

      <Modal
        open={guideOpen}
        title="Hướng dẫn thanh toán"
        onCancel={() => setGuideOpen(false)}
        footer={<Button onClick={() => setGuideOpen(false)}>Đóng</Button>}
      >
        <div className="bm-stack">
          <div className="bm-note">
            Quý cư dân vui lòng thanh toán học phí theo một trong các phương thức sau và giữ lại chứng từ để ban quản lý
            đối soát.
          </div>
          <div className="bm-note">
            <strong>Chuyển khoản</strong>
            <br />
            Ngân hàng: Vietcombank · Chi nhánh Hà Nội
            <br />
            Số tài khoản: 0123456789
            <br />
            Chủ tài khoản: BAN QUAN LY CHUNG CU BLUE MOON
            <br />
            Nội dung: {data.code} - {data.apartmentCode}
          </div>
          <div className="bm-note">
            <strong>Tiền mặt</strong>
            <br />
            Thanh toán tại văn phòng ban quản lý, tầng 1 tòa A, trong giờ hành chính.
            <br />
            Hotline: 1900 6868
          </div>
          <Alert
            type="info"
            showIcon
            title="Sau khi chuyển khoản, giao dịch sẽ được kế toán xác nhận và cập nhật vào hóa đơn."
          />
        </div>
      </Modal>
    </>
  )
}
