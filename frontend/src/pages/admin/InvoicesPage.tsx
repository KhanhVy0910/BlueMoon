import { useState } from 'react'
import { App as AntApp, Button, Input, Modal, Select, Space } from 'antd'
import { FileAddOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { date, money } from '../../lib/format'
import type { Invoice, InvoiceItem } from '../../types'

export function InvoicesPage() {
  const { message } = AntApp.useApp()
  const { periods, buildings, periodId, setPeriodId, buildingId, setBuildingId } = useUi()
  const [generating, setGenerating] = useState(false)
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [detail, setDetail] = useState<(Invoice & { items?: InvoiceItem[] }) | null>(null)
  const url = periodId ? `/invoices?billingPeriodId=${periodId}` : '/invoices'
  const { data, loading, reload } = useFetch<Invoice[]>(url, [periodId])

  const generate = async () => {
    if (!periodId) {
      message.error('Vui lòng chọn kỳ thanh toán')
      return
    }
    setGenerating(true)
    try {
      const response = await api.post('/invoices/generate', { billingPeriodId: periodId, buildingId })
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
        subtitle="Sinh hóa đơn theo kỳ và theo dõi thanh toán"
        actions={
          <Space>
            <Select
              style={{ width: 170 }} placeholder="Chọn kỳ" value={periodId ?? undefined}
              onChange={(v) => setPeriodId(v)}
              options={periods.map((p) => ({ label: p.name, value: p.id }))}
            />
            <Select
              style={{ width: 160 }} value={buildingId ?? 'ALL'}
              onChange={(v) => setBuildingId(v === 'ALL' ? null : Number(v))}
              options={[{ label: 'Tất cả tòa nhà', value: 'ALL' }, ...buildings.map((b) => ({ label: `Tòa ${b.code}`, value: b.id }))]}
            />
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<FileAddOutlined />} loading={generating} onClick={generate}>Tạo hóa đơn</Button>
          </Space>
        }
      />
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
          data={data ?? []}
          loading={loading}
        />
      </Panel>

      <Modal open={!!cancelTarget} title="Hủy hóa đơn" onCancel={() => setCancelTarget(null)} onOk={submitCancel} okText="Hủy hóa đơn" okButtonProps={{ danger: true }} cancelText="Đóng">
        <Input.TextArea rows={3} placeholder="Lý do hủy" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
      </Modal>

      <Modal open={!!detail} title={detail ? `Hóa đơn ${detail.invoiceNumber}` : ''} onCancel={() => setDetail(null)} footer={null} width={720}>
        {detail ? (
          <div>
            <div style={{ marginBottom: 12 }}>
              Căn hộ <strong>{detail.apartmentCode}</strong> · Kỳ <strong>{detail.periodName}</strong> · Trạng thái <StatusTag status={detail.status} />
            </div>
            <table style={{ width: '100%', fontSize: 12.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #eee' }}>
                  <th>Nội dung</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {(detail.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td>{item.description}</td>
                    <td>{item.quantity} {item.unit}</td>
                    <td>{money(item.unitPrice)}</td>
                    <td>{money(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ textAlign: 'right', marginTop: 12, fontWeight: 700 }}>
              Tổng: {money(detail.totalAmount)} · Đã thu: {money(detail.paidAmount)} · Còn nợ: {money(detail.debt)}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
