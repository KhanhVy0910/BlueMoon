import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { money } from '../../lib/format'
import type { Apartment } from '../../types'

export function DebtsPage() {
  const { data, loading } = useFetch<Apartment[]>('/finance/debts')

  return (
    <div>
      <PageHeader title="Công nợ" subtitle="Danh sách căn hộ còn công nợ cần thu" />
      <Panel noPadding>
        <DataTable<Apartment>
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
            { title: 'Tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
            { title: 'Chủ hộ', dataIndex: 'headName', key: 'headName' },
            { title: 'Diện tích', dataIndex: 'area', key: 'area', render: (v: number) => `${v} m²` },
            { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
