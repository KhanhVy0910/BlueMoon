import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { dateTime } from '../../lib/format'
import type { AuditLog } from '../../types'

export function AuditLogsPage() {
  const { data, loading } = useFetch<AuditLog[]>('/audit-logs')

  return (
    <div>
      <PageHeader title="Nhật ký hoạt động" subtitle="Lịch sử thao tác quan trọng trong hệ thống" />
      <Panel noPadding>
        <DataTable<AuditLog>
          columns={[
            { title: 'Thời điểm', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => dateTime(v) },
            { title: 'Người dùng', dataIndex: 'fullName', key: 'fullName' },
            { title: 'Hành động', dataIndex: 'action', key: 'action' },
            { title: 'Đối tượng', dataIndex: 'entityType', key: 'entityType' },
            { title: 'Chi tiết', dataIndex: 'details', key: 'details' },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
