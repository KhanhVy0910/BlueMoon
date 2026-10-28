import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  App as AntApp,
  Button,
  DatePicker,
  Descriptions,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Spin,
  Tag,
} from 'antd'
import {
  ArrowLeftOutlined,
  DownloadOutlined,
  EditOutlined,
  PayCircleOutlined,
  PrinterOutlined,
  StopOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, dateTime, methodLabels, money, number } from '../../lib/format'
import type { AuditLog, Invoice, InvoiceItem, Payment } from '../../types'

type Detail = Invoice & {
  items?: InvoiceItem[]
  paymentList?: Payment[]
  history?: AuditLog[]
}

export function InvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { message } = AntApp.useApp()
  const { data, loading, error, reload } = useFetch<Detail>(id ? `/invoices/${id}` : null)
  const canWrite = user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT'

  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER')
  const [paymentDate, setPaymentDate] = useState(dayjs())
  const [paymentNote, setPaymentNote] = useState('')
  const [paying, setPaying] = useState(false)

  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustAmount, setAdjustAmount] = useState<number>(0)
  const [adjustReason, setAdjustReason] = useState('')
  const [adjusting, setAdjusting] = useState(false)

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    if (data) setPaymentAmount(Number(data.debt))
  }, [data])

  if (error) return <Alert type="error" showIcon title={error} />
  if (loading || !data) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  const submitPayment = async () => {
    if (paymentAmount <= 0) {
      message.warning('Số tiền thanh toán phải lớn hơn 0')
      return
    }
    setPaying(true)
    try {
      await api.post('/payments', {
        invoiceId: data.id,
        amount: paymentAmount,
        method: paymentMethod,
        paidAt: paymentDate.format('YYYY-MM-DDTHH:mm:ss'),
        note: paymentNote,
      })
      message.success('Ghi nhận thanh toán thành công')
      setPaymentOpen(false)
      setPaymentNote('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setPaying(false)
    }
  }

  const submitAdjust = async () => {
    if (!adjustAmount) {
      message.warning('Số tiền điều chỉnh phải khác 0')
      return
    }
    if (!adjustReason.trim()) {
      message.warning('Vui lòng nhập lý do điều chỉnh')
      return
    }
    setAdjusting(true)
    try {
      await api.patch(`/invoices/${data.id}/adjust`, { amount: adjustAmount, reason: adjustReason })
      message.success('Điều chỉnh hóa đơn thành công')
      setAdjustOpen(false)
      setAdjustAmount(0)
      setAdjustReason('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setAdjusting(false)
    }
  }

  const submitCancel = async () => {
    if (!cancelReason.trim()) {
      message.warning('Vui lòng nhập lý do hủy hóa đơn')
      return
    }
    setCancelling(true)
    try {
      await api.patch(`/invoices/${data.id}/cancel`, { reason: cancelReason })
      message.success('Đã hủy hóa đơn')
      setCancelOpen(false)
      setCancelReason('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setCancelling(false)
    }
  }

  return (
    <>
      <PageHeader
        title={`Hóa đơn ${data.code}`}
        subtitle={`${data.apartmentCode} · ${data.periodName} · Hạn thanh toán ${date(data.dueDate)}`}
        actions={
          <>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/invoices')}>
              Quay lại
            </Button>
            <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
              In hóa đơn
            </Button>
            <Button icon={<DownloadOutlined />} onClick={() => window.print()}>
              Tải PDF
            </Button>
            {canWrite && data.status !== 'CANCELLED' ? (
              <>
                {Number(data.debt) > 0 ? (
                  <Button type="primary" icon={<PayCircleOutlined />} onClick={() => setPaymentOpen(true)}>
                    Ghi nhận thanh toán
                  </Button>
                ) : null}
                <Button icon={<EditOutlined />} onClick={() => setAdjustOpen(true)}>
                  Điều chỉnh
                </Button>
                {Number(data.paidAmount) === 0 ? (
                  <Button danger icon={<StopOutlined />} onClick={() => setCancelOpen(true)}>
                    Hủy hóa đơn
                  </Button>
                ) : null}
              </>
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
            <span>Tổng tiền hóa đơn</span>
            <strong>{money(data.totalAmount)}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Đã thanh toán</span>
            <strong style={{ color: '#18A66A' }}>{money(data.paidAmount)}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Còn nợ</span>
            <strong style={{ color: Number(data.debt) > 0 ? '#E45151' : '#18A66A' }}>{money(data.debt)}</strong>
          </div>
          <div className="bm-meta-item">
            <span>Ngày phát hành</span>
            <strong>{dateTime(data.issuedAt)}</strong>
          </div>
        </div>
      </Panel>

      <div className="bm-grid bm-grid-60-40" style={{ marginTop: 14 }}>
        <Panel title="Chi tiết các khoản phí" subtitle="Đơn giá và thành tiền tại thời điểm lập hóa đơn" noPadding>
          <DataTable<InvoiceItem>
            columns={[
              { title: 'Khoản phí', dataIndex: 'description', width: 320 },
              {
                title: 'Số lượng',
                dataIndex: 'quantity',
                width: 100,
                align: 'right',
                render: (value) => number(value),
              },
              { title: 'Đơn giá', dataIndex: 'unitPrice', width: 130, align: 'right', render: (value) => money(value) },
              { title: 'Thành tiền', dataIndex: 'amount', width: 150, align: 'right', render: (value) => money(value) },
            ]}
            data={data.items ?? []}
            pagination={false}
            emptyText="Hóa đơn chưa có khoản phí"
            scrollX={false}
          />
          <div style={{ padding: '12px 16px', borderTop: '1px solid #F0F2F5' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 40 }}>
              <span className="bm-small bm-muted">Tổng hóa đơn</span>
              <strong style={{ fontSize: 16 }}>{money(data.totalAmount)}</strong>
            </div>
          </div>
        </Panel>

        <Panel title="Thông tin thanh toán" subtitle="Lịch sử giao dịch của hóa đơn" noPadding>
          <DataTable<Payment>
            columns={[
              { title: 'Mã giao dịch', dataIndex: 'code', width: 130 },
              { title: 'Số tiền', dataIndex: 'amount', width: 120, align: 'right', render: (value) => money(value) },
              { title: 'Phương thức', dataIndex: 'method', width: 120, render: (value) => methodLabels[value] ?? value },
              { title: 'Thời gian', dataIndex: 'paidAt', width: 135, render: (value) => dateTime(value) },
              { title: 'Người ghi', dataIndex: 'recordedBy', width: 140 },
            ]}
            data={data.paymentList ?? []}
            pagination={false}
            emptyText="Chưa có thanh toán"
            scrollX={false}
          />
          <div style={{ padding: 16 }}>
            <div className="bm-inline" style={{ justifyContent: 'space-between' }}>
              <span className="bm-small bm-muted">Số dư còn nợ</span>
              <strong style={{ color: Number(data.debt) > 0 ? '#E45151' : '#18A66A' }}>{money(data.debt)}</strong>
            </div>
          </div>
        </Panel>
      </div>

      <div style={{ marginTop: 14 }}>
        <Panel title="Nhật ký điều chỉnh & thao tác" subtitle="Các thay đổi quan trọng trên hóa đơn được lưu vết" noPadding>
          <DataTable<AuditLog>
            columns={[
              { title: 'Thời gian', dataIndex: 'createdAt', width: 160, render: (value) => dateTime(value) },
              { title: 'Người thực hiện', dataIndex: 'username', width: 140 },
              { title: 'Thao tác', dataIndex: 'action', width: 220 },
              { title: 'Chi tiết', dataIndex: 'details', ellipsis: true },
              { title: 'Kết quả', dataIndex: 'result', width: 110, render: (value) => <StatusTag status={value} /> },
            ]}
            data={data.history ?? []}
            pagination={false}
            emptyText="Chưa có nhật ký điều chỉnh"
          />
        </Panel>
      </div>

      <Modal
        open={paymentOpen}
        title="Ghi nhận thanh toán"
        okText="Xác nhận thanh toán"
        cancelText="Hủy"
        onCancel={() => setPaymentOpen(false)}
        onOk={submitPayment}
        confirmLoading={paying}
      >
        <div className="bm-stack">
          <div className="bm-note">
            Hóa đơn <strong>{data.code}</strong> · Còn nợ <strong>{money(data.debt)}</strong>
          </div>
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Số tiền thanh toán
            </div>
            <InputNumber
              style={{ width: '100%' }}
              value={paymentAmount}
              min={1}
              max={Number(data.debt)}
              step={1000}
              onChange={(value) => setPaymentAmount(Number(value ?? 0))}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            />
          </div>
          <div className="bm-grid bm-grid-2">
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                Phương thức
              </div>
              <Select
                style={{ width: '100%' }}
                value={paymentMethod}
                onChange={setPaymentMethod}
                options={Object.entries(methodLabels).map(([value, label]) => ({ value, label }))}
              />
            </div>
            <div>
              <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
                Thời điểm thanh toán
              </div>
              <DatePicker
                showTime
                style={{ width: '100%' }}
                value={paymentDate}
                onChange={(value) => value && setPaymentDate(value)}
                format="DD/MM/YYYY HH:mm"
              />
            </div>
          </div>
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Ghi chú
            </div>
            <Input.TextArea rows={2} value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} />
          </div>
        </div>
      </Modal>

      <Modal
        open={adjustOpen}
        title="Điều chỉnh hóa đơn"
        okText="Lưu điều chỉnh"
        cancelText="Hủy"
        onCancel={() => setAdjustOpen(false)}
        onOk={submitAdjust}
        confirmLoading={adjusting}
      >
        <div className="bm-stack">
          <Alert
            type="warning"
            showIcon
            title="Điều chỉnh có lưu vết"
            description="Số tiền dương sẽ tăng tổng hóa đơn, số âm sẽ giảm tổng hóa đơn. Không thể giảm xuống thấp hơn số tiền đã thanh toán."
          />
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Số tiền điều chỉnh (VND)
            </div>
            <InputNumber
              style={{ width: '100%' }}
              value={adjustAmount}
              step={1000}
              onChange={(value) => setAdjustAmount(Number(value ?? 0))}
            />
          </div>
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Lý do điều chỉnh
            </div>
            <Input.TextArea rows={3} value={adjustReason} onChange={(event) => setAdjustReason(event.target.value)} />
          </div>
        </div>
      </Modal>

      <Modal
        open={cancelOpen}
        title="Hủy hóa đơn"
        okText="Hủy hóa đơn"
        cancelText="Không hủy"
        onCancel={() => setCancelOpen(false)}
        onOk={submitCancel}
        confirmLoading={cancelling}
        okButtonProps={{ danger: true }}
      >
        <div className="bm-stack">
          <Alert
            type="error"
            showIcon
            title="Thao tác không thể hoàn tác"
            description="Hóa đơn đã có thanh toán không thể hủy. Hóa đơn hủy sẽ được giữ lại trong lịch sử với trạng thái Đã hủy."
          />
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Lý do hủy
            </div>
            <Input.TextArea rows={3} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
          </div>
        </div>
      </Modal>
    </>
  )
}
