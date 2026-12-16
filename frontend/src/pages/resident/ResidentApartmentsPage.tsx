import { Tag } from 'antd'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { money, residentApartmentLiving, residentApartmentRole } from '../../lib/format'
import type { Apartment } from '../../types'

export function ResidentApartmentsPage() {
  const { data, loading } = useFetch<Apartment[]>('/resident/apartments')

  return (
    <div>
      <PageHeader title="Căn hộ của tôi" subtitle="Các căn hộ bạn đang ở, sở hữu hoặc có liên quan" />
      <Panel noPadding>
        <DataTable<Apartment>
          columns={[
            { title: 'Mã căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Tòa', dataIndex: 'buildingCode', key: 'buildingCode' },
            { title: 'Tầng', dataIndex: 'floorNumber', key: 'floorNumber' },
            { title: 'Diện tích', dataIndex: 'area', key: 'area', render: (v: number) => `${v} m²` },
            { title: 'Loại', dataIndex: 'apartmentType', key: 'apartmentType' },
            { title: 'Chủ hộ căn hộ', dataIndex: 'headName', key: 'headName', render: (v: string) => v || '—' },
            {
              title: 'Vai trò của bạn',
              key: 'role',
              render: (_: unknown, record: Apartment) => {
                const role = residentApartmentRole(record)
                return <Tag color={record.isHead ? 'success' : record.relationType === 'OWNER' ? 'blue' : record.relationType === 'TENANT' ? 'gold' : 'default'} style={{ marginInlineEnd: 0 }}>{role}</Tag>
              },
            },
            {
              title: 'Cư trú',
              key: 'living',
              render: (_: unknown, record: Apartment) => (
                <Tag color={record.isLiving ? 'success' : 'default'} style={{ marginInlineEnd: 0 }}>{residentApartmentLiving(record)}</Tag>
              ),
            },
            { title: 'Công nợ', dataIndex: 'debt', key: 'debt', render: (v: number) => money(v) },
            { title: 'Trạng thái căn hộ', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>
    </div>
  )
}
