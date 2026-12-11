import { App as AntApp, Select } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { api, errorMessage } from '../../lib/api'
import { date, money } from '../../lib/format'
import type { BillingPeriod } from '../../types'

export function BillingPeriodsPage() {
  const { message } = AntApp.useApp()

  const changeStatus = async (record: BillingPeriod, status: string, reload: () => void) => {
    try {
      await api.patch(`/billing-periods/${record.id}/status`, { status })
      message.success('Đã cập nhật trạng thái kỳ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<BillingPeriod>
      title="Kỳ thanh toán"
      subtitle="Lập kỳ hóa đơn và theo dõi tiến độ thu"
      listUrl="/billing-periods"
      createUrl="/billing-periods"
      updateUrl={(id) => `/billing-periods/${id}`}
      fields={[
        { name: 'code', label: 'Mã kỳ', required: true },
        { name: 'name', label: 'Tên kỳ', required: true },
        { name: 'startDate', label: 'Từ ngày', type: 'date', required: true },
        { name: 'endDate', label: 'Đến ngày', type: 'date', required: true },
        { name: 'dueDate', label: 'Hạn thanh toán', type: 'date', required: true },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Bản nháp', value: 'DRAFT' }, { label: 'Đang mở', value: 'OPEN' }, { label: 'Đã đóng', value: 'CLOSED' },
        ] },
        { name: 'note', label: 'Ghi chú', type: 'textarea' },
      ]}
      initialValues={(r) => ({
        code: r.code, name: r.name, startDate: r.startDate, endDate: r.endDate,
        dueDate: r.dueDate, status: r.status, note: r.note,
      })}
      columns={[
        { title: 'Mã', dataIndex: 'code', key: 'code' },
        { title: 'Tên kỳ', dataIndex: 'name', key: 'name' },
        { title: 'Bắt đầu', dataIndex: 'startDate', key: 'startDate', render: (v: string) => date(v) },
        { title: 'Kết thúc', dataIndex: 'endDate', key: 'endDate', render: (v: string) => date(v) },
        { title: 'Hạn', dataIndex: 'dueDate', key: 'dueDate', render: (v: string) => date(v) },
        { title: 'Số hóa đơn', dataIndex: 'invoiceCount', key: 'invoiceCount' },
        { title: 'Đã thu', dataIndex: 'paidAmount', key: 'paidAmount', render: (v: number) => money(v) },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={(record, reload) => (
        <Select
          size="small"
          value={record.status}
          style={{ width: 100 }}
          onChange={(value) => changeStatus(record, value, reload)}
          options={[
            { label: 'Nháp', value: 'DRAFT' },
            { label: 'Mở', value: 'OPEN' },
            { label: 'Đóng', value: 'CLOSED' },
          ]}
        />
      )}
    />
  )
}
