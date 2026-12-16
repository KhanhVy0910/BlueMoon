import { useMemo, useState } from 'react'
import { App as AntApp, Button, Tabs } from 'antd'
import { EntityPage } from '../../components/EntityPage'
import { LocationFilter, emptyLocation, type LocationValue } from '../../components/LocationFilter'
import { StatusTag } from '../../components/StatusTag'
import { useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { changeTypeLabels, date, registrationTypeLabels, relationshipLabels } from '../../lib/format'
import type { Apartment, Household, Resident, ResidenceRegistration, ResidentChange, ResidentRelation } from '../../types'

export function ResidentRecordsPage() {
  const { message } = AntApp.useApp()
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  const residents = useLookup<Resident>('/residents')
  const apartments = useLookup<Apartment>('/apartments')
  const households = useLookup<Household>('/households')
  const residentOptions = residents.map((r) => ({ label: `${r.residentCode} · ${r.fullName}`, value: r.id }))
  const apartmentOptions = apartments.map((a) => ({ label: a.apartmentCode, value: a.id }))
  const householdOptions = households.map((h) => ({ label: `${h.householdCode} · ${h.apartmentCode}`, value: h.id }))

  const matchingApartmentIds = useMemo(() => {
    if (!location.buildingId && !location.floorId && !location.apartmentId) return null
    return new Set(
      apartments
        .filter((a) => {
          if (location.apartmentId && a.id !== location.apartmentId) return false
          if (location.floorId && a.floorId !== location.floorId) return false
          if (location.buildingId && a.buildingId !== location.buildingId) return false
          return true
        })
        .map((a) => a.id),
    )
  }, [apartments, location])

  const matchingHouseholdIds = useMemo(() => {
    if (!matchingApartmentIds) return null
    return new Set(
      households
        .filter((h) => h.apartmentId && matchingApartmentIds.has(h.apartmentId))
        .map((h) => h.id),
    )
  }, [households, matchingApartmentIds])

  const matchingResidentIds = useMemo(() => {
    if (!matchingApartmentIds) return null
    return new Set(
      residents
        .filter((r) => {
          if (r.apartmentId && matchingApartmentIds.has(r.apartmentId)) return true
          if (r.householdId && matchingHouseholdIds?.has(r.householdId)) return true
          return false
        })
        .map((r) => r.id),
    )
  }, [matchingApartmentIds, matchingHouseholdIds, residents])

  const endRelation = async (id: number, reload: () => void) => {
    try {
      await api.patch(`/resident-relations/${id}/end`)
      message.success('Đã kết thúc quan hệ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <div>
      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
      </div>
      <Tabs
        items={[
          {
            key: 'relations',
            label: 'Quan hệ cư dân - căn hộ',
            children: (
              <EntityPage<ResidentRelation>
                title="Quan hệ cư dân - căn hộ"
                listUrl="/resident-relations"
                createUrl="/resident-relations"
                filterItem={(record) => !matchingApartmentIds || (record.apartmentId != null && matchingApartmentIds.has(record.apartmentId))}
                fields={[
                  { name: 'residentId', label: 'Cư dân', type: 'select', required: true, options: residentOptions },
                  { name: 'apartmentId', label: 'Căn hộ', type: 'select', required: true, options: apartmentOptions },
                  { name: 'relationshipType', label: 'Loại quan hệ', type: 'select', required: true, options: [
                    { label: 'Chủ sở hữu', value: 'OWNER' }, { label: 'Người thuê', value: 'TENANT' },
                    { label: 'Thành viên gia đình', value: 'FAMILY_MEMBER' },
                  ] },
                  { name: 'startDate', label: 'Ngày bắt đầu', type: 'date', required: true },
                  { name: 'endDate', label: 'Ngày kết thúc', type: 'date' },
                ]}
                columns={[
                  { title: 'Cư dân', dataIndex: 'residentName', key: 'residentName' },
                  { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
                  { title: 'Quan hệ', dataIndex: 'relationshipType', key: 'relationshipType', render: (v: string) => relationshipLabels[v] ?? v },
                  { title: 'Từ ngày', dataIndex: 'startDate', key: 'startDate', render: (v: string) => date(v) },
                  { title: 'Đến ngày', dataIndex: 'endDate', key: 'endDate', render: (v: string) => date(v) },
                  { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
                ]}
                extraActions={(record, reload) =>
                  record.status === 'ACTIVE' ? (
                    <Button size="small" type="link" onClick={() => endRelation(record.id, reload)}>Kết thúc</Button>
                  ) : null
                }
              />
            ),
          },
          {
            key: 'changes',
            label: 'Biến động cư dân',
            children: (
              <EntityPage<ResidentChange>
                title="Biến động cư dân"
                listUrl="/resident-changes"
                createUrl="/resident-changes"
                filterItem={(record) => !matchingResidentIds || (record.residentId != null && matchingResidentIds.has(record.residentId))}
                fields={[
                  { name: 'residentId', label: 'Cư dân', type: 'select', required: true, options: residentOptions },
                  { name: 'changeType', label: 'Loại biến động', type: 'select', required: true, options: [
                    { label: 'Sinh', value: 'BIRTH' }, { label: 'Tử', value: 'DEATH' },
                    { label: 'Chuyển đến', value: 'MOVE_IN' }, { label: 'Chuyển đi', value: 'MOVE_OUT' },
                    { label: 'Chuyển hộ', value: 'HOUSEHOLD_TRANSFER' },
                  ] },
                  { name: 'changeDate', label: 'Ngày', type: 'date', required: true },
                  { name: 'fromHouseholdId', label: 'Từ hộ', type: 'select', options: householdOptions },
                  { name: 'toHouseholdId', label: 'Đến hộ', type: 'select', options: householdOptions },
                  { name: 'note', label: 'Ghi chú', type: 'textarea' },
                ]}
                columns={[
                  { title: 'Cư dân', dataIndex: 'residentName', key: 'residentName' },
                  { title: 'Loại', dataIndex: 'changeType', key: 'changeType', render: (v: string) => changeTypeLabels[v] ?? v },
                  { title: 'Ngày', dataIndex: 'changeDate', key: 'changeDate', render: (v: string) => date(v) },
                  { title: 'Từ hộ', dataIndex: 'fromHouseholdCode', key: 'fromHouseholdCode' },
                  { title: 'Đến hộ', dataIndex: 'toHouseholdCode', key: 'toHouseholdCode' },
                  { title: 'Ghi chú', dataIndex: 'note', key: 'note' },
                ]}
              />
            ),
          },
          {
            key: 'registrations',
            label: 'Tạm trú / tạm vắng',
            children: (
              <EntityPage<ResidenceRegistration>
                title="Đăng ký tạm trú / tạm vắng"
                listUrl="/residence-registrations"
                createUrl="/residence-registrations"
                filterItem={(record) => !matchingResidentIds || (record.residentId != null && matchingResidentIds.has(record.residentId))}
                fields={[
                  { name: 'residentId', label: 'Cư dân', type: 'select', required: true, options: residentOptions },
                  { name: 'registrationType', label: 'Loại đăng ký', type: 'select', required: true, options: [
                    { label: 'Tạm trú', value: 'TEMP_RESIDENCE' }, { label: 'Tạm vắng', value: 'TEMP_ABSENCE' },
                  ] },
                  { name: 'startDate', label: 'Từ ngày', type: 'date', required: true },
                  { name: 'endDate', label: 'Đến ngày', type: 'date' },
                  { name: 'otherAddress', label: 'Địa chỉ khác', required: true, fullWidth: true },
                  { name: 'reason', label: 'Lý do', type: 'textarea' },
                ]}
                columns={[
                  { title: 'Cư dân', dataIndex: 'residentName', key: 'residentName' },
                  { title: 'Loại', dataIndex: 'registrationType', key: 'registrationType', render: (v: string) => registrationTypeLabels[v] ?? v },
                  { title: 'Từ ngày', dataIndex: 'startDate', key: 'startDate', render: (v: string) => date(v) },
                  { title: 'Đến ngày', dataIndex: 'endDate', key: 'endDate', render: (v: string) => date(v) },
                  { title: 'Địa chỉ', dataIndex: 'otherAddress', key: 'otherAddress' },
                  { title: 'Lý do', dataIndex: 'reason', key: 'reason' },
                ]}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
