import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Select, Space, Tabs } from 'antd'
import {
  ArrowLeftOutlined,
  CarOutlined,
  EditOutlined,
  ReloadOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { HierarchyBar } from '../../components/HierarchyBar'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DetailGrid, DetailStats } from '../../components/DetailLayer'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import {
  date,
  dateTime,
  fullNameInitials,
  relationshipLabels,
  residenceTypeLabels,
  statusLabels,
  vehicleTypeLabels,
} from '../../lib/format'
import type {
  Apartment,
  ApartmentStatusHistory,
  Household,
  Resident,
  VehicleRegistration,
} from '../../types'

export function PropertyApartmentDetailPage() {
  const navigate = useNavigate()
  const { apartmentId } = useParams()
  const key = Number(apartmentId)
  const { message } = AntApp.useApp()
  const { data: apartment, loading, reload: reloadApartment } = useFetch<Apartment>(`/apartments/${key}`, [key])
  const { data: households, reload: reloadHouseholds } = useFetch<Household[]>(`/households?apartmentId=${key}`, [key])
  const { data: history, reload: reloadHistory } = useFetch<ApartmentStatusHistory[]>(
    `/apartments/${key}/status-history`,
    [key],
  )
  const { data: vehicles } = useFetch<VehicleRegistration[]>(
    `/vehicle-registrations?apartmentId=${key}`,
    [key],
  )

  const activeHousehold = useMemo(
    () => (households ?? []).find((item) => item.status === 'ACTIVE') ?? (households ?? [])[0],
    [households],
  )
  const householdId = activeHousehold?.id
  const { data: residents } = useFetch<Resident[]>(householdId ? `/residents?householdId=${householdId}` : null, [householdId])

  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const openEdit = () => {
    if (!apartment) return
    form.setFieldsValue({
      area: apartment.area,
      apartmentType: apartment.apartmentType,
      status: apartment.status,
      note: apartment.note,
    })
    setEditOpen(true)
  }

  const submitEdit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.put(`/apartments/${key}`, {
        area: values.area,
        apartmentType: values.apartmentType,
        note: values.note,
      })
      if (values.status && apartment && values.status !== apartment.status) {
        await api.patch(`/apartments/${key}/status`, { status: values.status, reason: 'Cập nhật thông tin căn hộ' })
      }
      message.success('Đã cập nhật căn hộ')
      setEditOpen(false)
      reloadApartment()
      reloadHouseholds()
      reloadHistory()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (status: string) => {
    try {
      await api.patch(`/apartments/${key}/status`, { status })
      message.success('Đã cập nhật trạng thái căn hộ')
      reloadApartment()
      reloadHistory()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  if (!apartment && !loading) {
    return (
      <div>
        <HierarchyBar items={[{ label: 'Mặt bằng', to: '/admin/buildings' }, { label: 'Căn hộ' }]} />
        <Panel>
          <div className="bm-level-empty">Không tìm thấy căn hộ.</div>
        </Panel>
      </div>
    )
  }

  return (
    <div>
      <HierarchyBar
        items={[
          { label: 'Mặt bằng', to: '/admin/buildings' },
          {
            label: apartment ? `Tòa ${apartment.buildingCode}` : 'Tòa nhà',
            to: apartment?.buildingId ? `/admin/buildings/${apartment.buildingId}` : undefined,
          },
          {
            label: apartment ? `Tầng ${apartment.floorNumber}` : 'Tầng',
            to:
              apartment?.buildingId && apartment?.floorId
                ? `/admin/buildings/${apartment.buildingId}/floors/${apartment.floorId}`
                : undefined,
          },
          { label: apartment ? `Căn ${apartment.apartmentCode}` : 'Căn hộ' },
        ]}
      />
      <PageHeader
        title={apartment ? `Căn hộ ${apartment.apartmentCode}` : 'Căn hộ'}
        subtitle={apartment ? `${apartment.buildingName || `Tòa ${apartment.buildingCode}`} · Tầng ${apartment.floorNumber} · ${apartment.apartmentType}` : undefined}
        actions={
          apartment ? (
            <Space wrap>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() =>
                  navigate(
                    apartment.buildingId && apartment.floorId
                      ? `/admin/buildings/${apartment.buildingId}/floors/${apartment.floorId}`
                      : `/admin/buildings/${apartment.buildingId ?? ''}`,
                  )
                }
              >
                Về tầng
              </Button>
              <Button icon={<EditOutlined />} onClick={openEdit}>Sửa thông tin</Button>
              <Button icon={<ReloadOutlined />} onClick={reloadApartment}>Làm mới</Button>
            </Space>
          ) : null
        }
      />

      {apartment ? (
        <>
          <div className="bm-finance-kpis">
            <KpiCard
              label="Trạng thái"
              value={statusLabels[apartment.status] ?? apartment.status}
              sub={apartment.householdCode ? `Hộ ${apartment.householdCode}` : 'Chưa có hộ hoạt động'}
              icon={<TeamOutlined />}
              tone="blue"
              loading={loading}
            />
            <KpiCard
              label="Cư dân"
              value={apartment.residentCount ?? 0}
              sub={`${(residents ?? []).length} người trong hộ`}
              icon={<TeamOutlined />}
              tone="teal"
              loading={loading}
              onClick={() => residents?.length && navigate(`/admin/residents/households/${activeHousehold?.id}`)}
            />
            <KpiCard
              label="Diện tích"
              value={`${apartment.area} m²`}
              sub={`Loại ${apartment.apartmentType}`}
              icon={<TeamOutlined />}
              tone="green"
              loading={loading}
            />
            <KpiCard
              label="Phương tiện"
              value={vehicles?.length ?? 0}
              sub="Xe đăng ký theo căn hộ"
              icon={<CarOutlined />}
              tone="orange"
              loading={loading}
            />
          </div>

          <Panel title="Thao tác nhanh" subtitle="Cập nhật trạng thái căn hộ">
            <Space wrap>
              <Button
                type={apartment.status === 'OCCUPIED' ? 'primary' : 'default'}
                onClick={() => changeStatus('OCCUPIED')}
              >
                Đang sử dụng
              </Button>
              <Button
                type={apartment.status === 'VACANT' ? 'primary' : 'default'}
                onClick={() => changeStatus('VACANT')}
              >
                Trống
              </Button>
              <Button
                type={apartment.status === 'MAINTENANCE' ? 'primary' : 'default'}
                onClick={() => changeStatus('MAINTENANCE')}
              >
                Đang bảo trì
              </Button>
            </Space>
          </Panel>

          <Panel noPadding>
            <Tabs
              className="bm-detail-tabs"
              style={{ padding: '0 16px' }}
              defaultActiveKey="residents"
              items={[
                {
                  key: 'residents',
                  label: `Cư dân (${residents?.length ?? 0})`,
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      {residents?.length ? (
                        <div className="bm-person-list" style={{ paddingTop: 12 }}>
                          {residents.map((resident) => (
                            <div
                              key={resident.id}
                              className="bm-person-card"
                              role="button"
                              tabIndex={0}
                              onClick={() => navigate(`/admin/residents/${resident.id}`)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault()
                                  navigate(`/admin/residents/${resident.id}`)
                                }
                              }}
                            >
                              <div className="bm-person-main">
                                <span className="bm-person-avatar">{fullNameInitials(resident.fullName)}</span>
                                <div>
                                  <div className="bm-person-name">{resident.fullName}</div>
                                  <div className="bm-person-meta">
                                    {relationshipLabels[resident.relationshipToHead] ?? resident.relationshipToHead}
                                    {' · '}
                                    {residenceTypeLabels[resident.residenceType] ?? resident.residenceType}
                                    {resident.phone ? ` · ${resident.phone}` : ''}
                                  </div>
                                </div>
                              </div>
                              <div className="bm-person-side">
                                <StatusTag status={resident.status} />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bm-level-empty" style={{ marginTop: 12, marginBottom: 12 }}>
                          Căn hộ chưa có cư dân đang sinh sống.
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'info',
                  label: 'Thông tin căn hộ',
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      <DetailStats
                        items={[
                          { label: 'Diện tích', value: `${apartment.area} m²` },
                          { label: 'Loại', value: apartment.apartmentType },
                          { label: 'Cư dân', value: apartment.residentCount ?? 0 },
                        ]}
                      />
                      <DetailGrid
                        items={[
                          { label: 'Mã căn hộ', value: apartment.apartmentCode },
                          { label: 'Tòa nhà', value: `${apartment.buildingCode} · ${apartment.buildingName}` },
                          { label: 'Tầng', value: apartment.floorNumber },
                          { label: 'Trạng thái', value: statusLabels[apartment.status] ?? apartment.status },
                          { label: 'Hộ đang hoạt động', value: apartment.householdCode || '—' },
                          { label: 'Chủ hộ', value: apartment.headName || '—' },
                          { label: 'Ghi chú', value: apartment.note },
                          { label: 'Tạo lúc', value: dateTime(apartment.createdAt) },
                        ]}
                      />
                    </div>
                  ),
                },
                {
                  key: 'history',
                  label: `Lịch sử trạng thái (${history?.length ?? 0})`,
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      {history?.length ? (
                        <div className="bm-detail-list">
                          {history.map((item) => (
                            <div className="bm-detail-line" key={item.id}>
                              <div>
                                <strong>
                                  {item.oldStatus ? statusLabels[item.oldStatus] ?? item.oldStatus : '—'} →{' '}
                                  {statusLabels[item.newStatus] ?? item.newStatus}
                                </strong>
                                <div>
                                  <span>{item.reason || 'Không có ghi chú'}</span>
                                </div>
                              </div>
                              <span>{dateTime(item.changedAt)}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bm-level-empty" style={{ marginTop: 12 }}>Chưa có lịch sử thay đổi.</div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'vehicles',
                  label: `Phương tiện (${vehicles?.length ?? 0})`,
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      {vehicles?.length ? (
                        <div className="bm-detail-list">
                          {vehicles.map((vehicle) => (
                            <div className="bm-detail-line" key={vehicle.id}>
                              <div>
                                <strong>{vehicle.licensePlate}</strong>
                                <div>
                                  <span>
                                    {vehicleTypeLabels[vehicle.vehicleType] ?? vehicle.vehicleType}
                                    {vehicle.brand ? ` · ${vehicle.brand}` : ''}
                                    {vehicle.color ? ` · ${vehicle.color}` : ''}
                                    {vehicle.residentName ? ` · ${vehicle.residentName}` : ''}
                                  </span>
                                </div>
                                <div>
                                  <span>
                                    Từ {date(vehicle.startDate)}
                                    {vehicle.endDate ? ` → ${date(vehicle.endDate)}` : ''}
                                    {vehicle.cardCode ? ` · Thẻ ${vehicle.cardCode}` : ' · Chưa cấp thẻ'}
                                    {vehicle.note ? ` · ${vehicle.note}` : ''}
                                  </span>
                                </div>
                              </div>
                              <StatusTag status={vehicle.status} />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bm-level-empty" style={{ marginTop: 12 }}>Căn hộ chưa có phương tiện đăng ký.</div>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </Panel>

          <Modal
            open={editOpen}
            title="Cập nhật căn hộ"
            onCancel={() => setEditOpen(false)}
            onOk={submitEdit}
            confirmLoading={saving}
            okText="Lưu"
            cancelText="Hủy"
          >
            <Form form={form} layout="vertical">
              <Form.Item name="area" label="Diện tích (m²)" rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
              <Form.Item name="apartmentType" label="Loại căn hộ" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Studio', value: 'STUDIO' },
                    { label: '1 phòng ngủ', value: '1BR' },
                    { label: '2 phòng ngủ', value: '2BR' },
                    { label: '3 phòng ngủ', value: '3BR' },
                    { label: 'Penthouse', value: 'PENTHOUSE' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Trống', value: 'VACANT' },
                    { label: 'Đang sử dụng', value: 'OCCUPIED' },
                    { label: 'Đang bảo trì', value: 'MAINTENANCE' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="note" label="Ghi chú">
                <Input.TextArea rows={2} />
              </Form.Item>
            </Form>
          </Modal>
        </>
      ) : null}
    </div>
  )
}
