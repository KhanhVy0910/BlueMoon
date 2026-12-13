import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { money } from '../../lib/format'
import type { Apartment } from '../../types'

export function ResidentApartmentsPage() {
  const { data, loading } = useFetch<Apartment[]>('/resident/apartments')

  return (
    <div>
      <PageHeader title="Căn hộ của tôi" subtitle="Các căn hộ bạn đang liên quan" />
      <Panel noPadding>
        <DataTable<Apartment>
          columns={[
            { title: 'Mã căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
            { title: 'Tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
            { title: 'Diện tích', dataIndex: 'area', key: 'area', render: (v: number) => `${v} m²` },
            { title: 'Loại', dataIndex: 'apartmentType', key: 'apartmentType' },
            { title: 'Chủ hộ', dataIndex: 'headName', key: 'headName' },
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
