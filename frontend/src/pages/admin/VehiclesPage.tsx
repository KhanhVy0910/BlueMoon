import { EntityPage } from '../../components/EntityPage'
import { vehicleTypeLabels } from '../../lib/format'
import type { Vehicle } from '../../types'

export function VehiclesPage() {
  return (
    <EntityPage<Vehicle>
      title="Phương tiện"
      subtitle="Danh mục xe có biển số đăng ký gửi tại chung cư"
      listUrl="/vehicles"
      createUrl="/vehicles"
      updateUrl={(id) => `/vehicles/${id}`}
      fields={[
        { name: 'licensePlate', label: 'Biển số', required: true },
        { name: 'vehicleType', label: 'Loại xe', type: 'select', required: true, options: [
          { label: 'Xe máy', value: 'MOTORBIKE' },
          { label: 'Ô tô', value: 'CAR' },
          { label: 'Xe máy điện', value: 'ELECTRIC_MOTORBIKE' },
          { label: 'Xe đạp điện', value: 'ELECTRIC_BICYCLE' },
        ] },
        { name: 'brand', label: 'Hãng xe' },
        { name: 'color', label: 'Màu sắc' },
      ]}
      initialValues={(r) => ({ licensePlate: r.licensePlate, vehicleType: r.vehicleType, brand: r.brand, color: r.color })}
      columns={[
        { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate' },
        { title: 'Loại xe', dataIndex: 'vehicleType', key: 'vehicleType', render: (v: string) => vehicleTypeLabels[v] ?? v },
        { title: 'Hãng', dataIndex: 'brand', key: 'brand' },
        { title: 'Màu', dataIndex: 'color', key: 'color' },
      ]}
    />
  )
}
