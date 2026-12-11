import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { dateTime, usageTypeLabels } from '../../lib/format'
import type { CardAssignment } from '../../types'

export function ResidentCardsPage() {
  const { data, loading } = useFetch<CardAssignment[]>('/resident/cards')

  return (
    <div>
      <PageHeader title="Thẻ của tôi" subtitle="Thẻ thang máy và gửi xe được cấp" />
      <Panel noPadding>
        <DataTable<CardAssignment>
          columns={[
            { title: 'Mã thẻ', dataIndex: 'cardCode', key: 'cardCode' },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Mục đích', dataIndex: 'usageType', key: 'usageType', render: (v: string) => usageTypeLabels[v] ?? v },
            { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate' },
            { title: 'Cấp lúc', dataIndex: 'issuedAt', key: 'issuedAt', render: (v: string) => dateTime(v) },
            { title: 'Trạng thái', dataIndex: 'endedAt', key: 'status', render: (v: string) => <StatusTag status={v ? 'ENDED' : 'ACTIVE'} /> },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
