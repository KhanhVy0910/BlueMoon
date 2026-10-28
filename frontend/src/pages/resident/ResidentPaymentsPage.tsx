import { useNavigate } from 'react-router-dom'
import { Alert, Button, Spin } from 'antd'
import { ArrowLeftOutlined, DownloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { dateTime, exportCsv, methodLabels, money } from '../../lib/format'
import type { Payment } from '../../types'

export function ResidentPaymentsPage() {
  const navigate = useNavigate()
  const { data, loading, error } = useFetch<Payment[]>('/resident/payments')
  const total = (data ?? []).reduce((sum, item) => sum + Number(item.amount), 0)

  if (error) return <Alert type="error" showIcon title={error} />

  const exportData = () => {
    exportCsv(
      'lich-su-thanh-toan.csv',
      (data ?? []).map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã giao dịch' },
        { key: 'invoiceCode', label: 'Hóa đơn' },
        { key: 'amount', label: 'Số tiền' },
        { key: 'method', label: 'Phương thức', format: (value) => methodLabels[String(value)] ?? String(value ?? '') },
        { key: 'paidAt', label: 'Thời gian' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Lịch sử thanh toán"
        subtitle="Tất cả giao dịch thanh toán đã được ghi nhận cho căn hộ của bạn."
        actions={
          <>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/resident/invoices')}>
              Hóa đơn
            </Button>
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất dữ liệu
            </Button>
          </>
        }
      />

      <div className="bm-note" style={{ marginBottom: 14 }}>
        Tổng tiền đã thanh toán: <strong>{money(total)}</strong> · Số giao dịch: <strong>{data?.length ?? 0}</strong>
      </div>

      <Panel noPadding>
        <Spin spinning={loading}>
          <DataTable<Payment>
            columns={[
              { title: 'Mã giao dịch', dataIndex: 'code', width: 190 },
              { title: 'Hóa đơn', dataIndex: 'invoiceCode', width: 190, render: (value) => <span className="bm-link">{value}</span> },
              { title: 'Số tiền', dataIndex: 'amount', width: 140, align: 'right', render: (value) => money(value) },
              { title: 'Phương thức', dataIndex: 'method', width: 130, render: (value) => methodLabels[value] ?? value },
              { title: 'Thời gian', dataIndex: 'paidAt', width: 160, render: (value) => dateTime(value) },
              { title: 'Người ghi nhận', dataIndex: 'recordedBy', width: 160 },
              { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            ]}
            data={data ?? []}
            loading={loading}
            onRow={(record) => ({ onClick: () => navigate(`/resident/invoices/${record.invoiceId}`) })}
            emptyText="Chưa có giao dịch thanh toán"
          />
        </Spin>
      </Panel>
    </>
  )
}
