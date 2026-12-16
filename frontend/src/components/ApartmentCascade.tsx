import { Select } from 'antd'
import { useLookup } from '../lib/hooks'
import type { Apartment, Building, Floor } from '../types'
import type { LocationValue } from './LocationFilter'

export function ApartmentCascade({
  value,
  onChange,
}: {
  value: LocationValue
  onChange: (value: LocationValue) => void
}) {
  const buildings = useLookup<Building>('/buildings')
  const floors = useLookup<Floor>(value.buildingId ? `/floors?buildingId=${value.buildingId}` : null)
  const apartments = useLookup<Apartment>(value.floorId ? `/apartments?floorId=${value.floorId}` : null)

  return (
    <div className="bm-apartment-cascade">
      <div>
        <div className="bm-field-label">Tòa nhà</div>
        <Select
          style={{ width: '100%' }}
          showSearch
          optionFilterProp="label"
          placeholder="Chọn tòa nhà"
          value={value.buildingId ?? undefined}
          options={buildings.map((building) => ({
            label: `Tòa ${building.code}${building.name ? ` · ${building.name}` : ''}`,
            value: building.id,
          }))}
          onChange={(next) =>
            onChange({ buildingId: Number(next), floorId: null, apartmentId: null })
          }
        />
      </div>
      <div>
        <div className="bm-field-label">Tầng</div>
        <Select
          style={{ width: '100%' }}
          placeholder="Chọn tầng"
          disabled={!value.buildingId}
          value={value.floorId ?? undefined}
          options={floors.map((floor) => ({
            label: `Tầng ${floor.floorNumber}`,
            value: floor.id,
          }))}
          onChange={(next) =>
            onChange({ ...value, floorId: Number(next), apartmentId: null })
          }
        />
      </div>
      <div>
        <div className="bm-field-label">Căn hộ</div>
        <Select
          style={{ width: '100%' }}
          showSearch
          optionFilterProp="label"
          placeholder="Chọn căn hộ"
          disabled={!value.floorId}
          value={value.apartmentId ?? undefined}
          options={apartments.map((apartment) => ({
            label: `${apartment.apartmentCode}${apartment.headName ? ` · ${apartment.headName}` : ''}`,
            value: apartment.id,
          }))}
          onChange={(next) => onChange({ ...value, apartmentId: Number(next) })}
        />
      </div>
    </div>
  )
}
