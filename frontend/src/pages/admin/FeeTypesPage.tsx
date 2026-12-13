import { App as AntApp, Button, Tag } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { api, errorMessage } from '../../lib/api'
import { calculationMethodLabels, dataSourceLabels, feeCategoryLabels, money } from '../../lib/format'
import type { FeeType } from '../../types'

export function FeeTypesPage() {
  const { message } = AntApp.useApp()

  const toggle = async (record: FeeType, reload: () => void) => {
    try {
      await api.patch(`/fee-types/${record.id}/status`, { isActive: !record.isActive })
      message.success('Đã cập nhật trạng thái')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<FeeType>
      title="Danh mục phí"
      subtitle="Cấu hình cách tính và nguồn dữ liệu cho từng loại phí"
      listUrl="/fee-types"
      createUrl="/fee-types"
      updateUrl={(id) => `/fee-types/${id}`}
      fields={[
        { name: 'code', label: 'Mã phí', required: true },
        { name: 'name', label: 'Tên phí', required: true },
        { name: 'category', label: 'Nhóm', type: 'select', required: true, options: [
          { label: 'Bắt buộc', value: 'MANDATORY' }, { label: 'Tự nguyện', value: 'VOLUNTARY' },
        ] },
        { name: 'calculationMethod', label: 'Cách tính', type: 'select', required: true, options: [
          { label: 'Theo diện tích', value: 'PER_AREA' }, { label: 'Theo chỉ số', value: 'PER_USAGE' },
          { label: 'Theo số lượng', value: 'PER_QUANTITY' }, { label: 'Cố định', value: 'FIXED' },
          { label: 'Tự nguyện', value: 'FREE_AMOUNT' },
        ] },
        { name: 'dataSource', label: 'Nguồn dữ liệu', type: 'select', required: true, options: [
          { label: 'Căn hộ', value: 'APARTMENT' }, { label: 'Công tơ', value: 'METER' },
          { label: 'Phương tiện', value: 'VEHICLE' }, { label: 'Thủ công', value: 'MANUAL' },
        ] },
        { name: 'meterType', label: 'Loại công tơ (nếu METER)', type: 'select', options: [
          { label: 'Điện', value: 'ELECTRICITY' }, { label: 'Nước', value: 'WATER' },
        ] },
        { name: 'vehicleType', label: 'Loại xe (nếu VEHICLE)', type: 'select', options: [
          { label: 'Xe máy', value: 'MOTORBIKE' }, { label: 'Ô tô', value: 'CAR' },
          { label: 'Xe máy điện', value: 'ELECTRIC_MOTORBIKE' }, { label: 'Xe đạp điện', value: 'ELECTRIC_BICYCLE' },
        ] },
        { name: 'unit', label: 'Đơn vị' },
        { name: 'defaultUnitPrice', label: 'Đơn giá', type: 'number', min: 0 },
        { name: 'isActive', label: 'Đang áp dụng', type: 'switch' },
        { name: 'description', label: 'Mô tả', type: 'textarea' },
      ]}
      initialValues={(r) => ({
        code: r.code, name: r.name, category: r.category, calculationMethod: r.calculationMethod,
        dataSource: r.dataSource, meterType: r.meterType, vehicleType: r.vehicleType, unit: r.unit,
        defaultUnitPrice: r.defaultUnitPrice, isActive: r.isActive, description: r.description,
      })}
      columns={[
        { title: 'Mã', dataIndex: 'code', key: 'code' },
        { title: 'Tên phí', dataIndex: 'name', key: 'name' },
        { title: 'Nhóm', dataIndex: 'category', key: 'category', render: (v: string) => feeCategoryLabels[v] ?? v },
        { title: 'Cách tính', dataIndex: 'calculationMethod', key: 'calculationMethod', render: (v: string) => calculationMethodLabels[v] ?? v },
        { title: 'Nguồn', dataIndex: 'dataSource', key: 'dataSource', render: (v: string) => dataSourceLabels[v] ?? v },
        { title: 'Đơn giá', dataIndex: 'defaultUnitPrice', key: 'defaultUnitPrice', render: (v: number) => (v == null ? '—' : money(v)) },
        { title: 'Đang áp dụng', dataIndex: 'isActive', key: 'isActive', render: (v: boolean) => <Tag color={v ? 'success' : 'default'}>{v ? 'Có' : 'Không'}</Tag> },
      ]}
      extraActions={(record, reload) => (
        <Button size="small" type="link" onClick={() => toggle(record, reload)}>
          {record.isActive ? 'Tắt' : 'Bật'}
        </Button>
      )}
    />
  )
}
