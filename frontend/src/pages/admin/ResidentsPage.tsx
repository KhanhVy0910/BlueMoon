import { App as AntApp, Button } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { date, genderLabels, relationshipLabels, residenceTypeLabels } from '../../lib/format'
import type { Household, Resident } from '../../types'

export function ResidentsPage() {
  const { message } = AntApp.useApp()
  const households = useLookup<Household>('/households')
  const householdOptions = households.map((h) => ({ label: `${h.householdCode} · ${h.apartmentCode}`, value: h.id }))

  const moveOut = async (record: Resident, reload: () => void) => {
    try {
      await api.patch(`/residents/${record.id}/move-out`, {})
      message.success('Đã ghi nhận cư dân chuyển đi')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <EntityPage<Resident>
      title="Cư dân"
      subtitle="Hồ sơ nhân khẩu thuộc các hộ gia đình"
      listUrl="/residents"
      createUrl="/residents"
      updateUrl={(id) => `/residents/${id}`}
      fields={[
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'householdId', label: 'Hộ gia đình', type: 'select', options: householdOptions },
        { name: 'relationshipToHead', label: 'Quan hệ với chủ hộ', type: 'select', required: true, options: [
          { label: 'Chủ hộ', value: 'HEAD' }, { label: 'Vợ/Chồng', value: 'SPOUSE' },
          { label: 'Con', value: 'CHILD' }, { label: 'Cha/Mẹ', value: 'PARENT' },
          { label: 'Anh/Chị/Em', value: 'SIBLING' }, { label: 'Khác', value: 'OTHER' },
        ] },
        { name: 'dob', label: 'Ngày sinh', type: 'date' },
        { name: 'gender', label: 'Giới tính', type: 'select', options: [
          { label: 'Nam', value: 'MALE' }, { label: 'Nữ', value: 'FEMALE' },
        ] },
        { name: 'idNumber', label: 'CCCD/CMND' },
        { name: 'phone', label: 'Điện thoại' },
        { name: 'email', label: 'Email' },
        { name: 'residenceType', label: 'Loại cư trú', type: 'select', options: [
          { label: 'Thường trú', value: 'PERMANENT' }, { label: 'Tạm trú', value: 'TEMPORARY' },
        ] },
        { name: 'status', label: 'Trạng thái', type: 'select', options: [
          { label: 'Đang hoạt động', value: 'ACTIVE' }, { label: 'Đã chuyển đi', value: 'MOVED_OUT' },
          { label: 'Đã mất', value: 'DECEASED' },
        ] },
      ]}
      initialValues={(r) => ({
        fullName: r.fullName, householdId: r.householdId, relationshipToHead: r.relationshipToHead,
        dob: r.dob, gender: r.gender, idNumber: r.idNumber, phone: r.phone, email: r.email,
        residenceType: r.residenceType, status: r.status,
      })}
      columns={[
        { title: 'Mã', dataIndex: 'residentCode', key: 'residentCode' },
        { title: 'Họ tên', dataIndex: 'fullName', key: 'fullName' },
        { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
        { title: 'Quan hệ', dataIndex: 'relationshipToHead', key: 'relationshipToHead', render: (v: string) => relationshipLabels[v] ?? v },
        { title: 'Ngày sinh', dataIndex: 'dob', key: 'dob', render: (v: string) => date(v) },
        { title: 'Giới tính', dataIndex: 'gender', key: 'gender', render: (v: string) => genderLabels[v] ?? '—' },
        { title: 'Điện thoại', dataIndex: 'phone', key: 'phone' },
        { title: 'Cư trú', dataIndex: 'residenceType', key: 'residenceType', render: (v: string) => residenceTypeLabels[v] ?? v },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
      ]}
      extraActions={(record, reload) =>
        record.status === 'ACTIVE' ? (
          <Button size="small" type="link" onClick={() => moveOut(record, reload)}>Chuyển đi</Button>
        ) : null
      }
    />
  )
}
