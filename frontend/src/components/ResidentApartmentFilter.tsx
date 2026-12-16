import { Select } from 'antd'
import { useFetch } from '../lib/hooks'
import { residentApartmentRole } from '../lib/format'
import type { Apartment } from '../types'

export function ResidentApartmentFilter({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const { data } = useFetch<Apartment[]>('/resident/apartments')
  if (!data || data.length <= 1) return null
  return (
    <Select
      style={{ width: 240 }}
      value={value}
      onChange={onChange}
      options={[
        { label: `Tất cả căn hộ (${data.length})`, value: 'ALL' },
        ...data.map((apartment) => ({
          label: `${apartment.apartmentCode}${apartment.buildingCode ? ` · Tòa ${apartment.buildingCode}` : ''}${apartment.isLiving ? ' · Đang ở' : ` · ${residentApartmentRole(apartment)}`}`,
          value: String(apartment.id),
        })),
      ]}
    />
  )
}
