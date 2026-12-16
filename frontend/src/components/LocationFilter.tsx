import { Select } from 'antd'
import { useLookup } from '../lib/hooks'
import type { Apartment, Building, Floor } from '../types'

export interface LocationValue {
  buildingId: number | null
  floorId: number | null
  apartmentId: number | null
}

export const emptyLocation: LocationValue = {
  buildingId: null,
  floorId: null,
  apartmentId: null,
}

export function locationQuery(value: LocationValue) {
  const params = new URLSearchParams()
  if (value.buildingId) params.set('buildingId', String(value.buildingId))
  if (value.floorId) params.set('floorId', String(value.floorId))
  if (value.apartmentId) params.set('apartmentId', String(value.apartmentId))
  return params
}

export function LocationFilter({
  value,
  onChange,
}: {
  value: LocationValue
  onChange: (value: LocationValue) => void
}) {
  const buildings = useLookup<Building>('/buildings')
  const floors = useLookup<Floor>(value.buildingId ? `/floors?buildingId=${value.buildingId}` : null)
  const apartmentsUrl = value.floorId
    ? `/apartments?floorId=${value.floorId}`
    : value.buildingId
      ? `/apartments?buildingId=${value.buildingId}`
      : '/apartments'
  const apartments = useLookup<Apartment>(apartmentsUrl)

  return (
    <div className="bm-location-filter">
      <Select
        size="small"
        allowClear
        showSearch
        optionFilterProp="label"
        placeholder="Tất cả tòa nhà"
        value={value.buildingId ?? undefined}
        style={{ width: 150 }}
        options={buildings.map((building) => ({
          label: `Tòa ${building.code}`,
          value: building.id,
        }))}
        onChange={(next) =>
          onChange({
            buildingId: next ? Number(next) : null,
            floorId: null,
            apartmentId: null,
          })
        }
      />
      <Select
        size="small"
        allowClear
        placeholder="Tất cả tầng"
        disabled={!value.buildingId}
        value={value.floorId ?? undefined}
        style={{ width: 132 }}
        options={floors.map((floor) => ({
          label: `Tầng ${floor.floorNumber}`,
          value: floor.id,
        }))}
        onChange={(next) =>
          onChange({
            ...value,
            floorId: next ? Number(next) : null,
            apartmentId: null,
          })
        }
      />
      <Select
        size="small"
        allowClear
        showSearch
        optionFilterProp="label"
        placeholder="Tất cả căn hộ"
        value={value.apartmentId ?? undefined}
        style={{ width: 160 }}
        options={apartments.map((apartment) => ({
          label: `${apartment.apartmentCode}${apartment.buildingCode ? ` · ${apartment.buildingCode}` : ''}`,
          value: apartment.id,
        }))}
        onChange={(next) =>
          onChange({
            ...value,
            apartmentId: next ? Number(next) : null,
          })
        }
      />
    </div>
  )
}
