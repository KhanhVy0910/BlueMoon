import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { App as AntApp, Button, Space, Tabs } from 'antd'
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { HierarchyBar } from '../../components/HierarchyBar'
import { Panel } from '../../components/Panel'
import { DetailGrid, DetailStats } from '../../components/DetailLayer'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import {
  changeTypeLabels,
  date,
  dateTime,
  genderLabels,
  registrationTypeLabels,
  relationshipLabels,
  residenceTypeLabels,
  statusLabels,
} from '../../lib/format'
import type { Resident, ResidentChange, ResidentRelation, ResidenceRegistration } from '../../types'

export function ResidentProfilePage() {
  const navigate = useNavigate()
  const { residentId } = useParams()
  const key = Number(residentId)
  const { message, modal } = AntApp.useApp()
  const { data: resident, loading, reload } = useFetch<Resident>(`/residents/${key}`, [key])
  const { data: relations } = useFetch<ResidentRelation[]>(`/resident-relations?residentId=${key}`, [key])
  const { data: changes, reload: reloadChanges } = useFetch<ResidentChange[]>(`/resident-changes?residentId=${key}`, [key])
  const { data: registrations } = useFetch<ResidenceRegistration[]>(`/residence-registrations?residentId=${key}`, [key])
  const [moving, setMoving] = useState(false)

  const moveOut = async () => {
    try {
      setMoving(true)
      await api.patch(`/residents/${key}/move-out`, {})
      message.success('Đã ghi nhận cư dân chuyển đi')
      reload()
      reloadChanges()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setMoving(false)
    }
  }

  const confirmMoveOut = () => {
    modal.confirm({
      title: 'Ghi nhận cư dân chuyển đi?',
      content: 'Cư dân sẽ được đánh dấu đã chuyển đi và giải phóng khỏi hộ hiện tại.',
      okText: 'Chuyển đi',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: moveOut,
    })
  }

  if (!resident && !loading) {
    return (
      <div>
        <HierarchyBar items={[{ label: 'Cư dân', to: '/admin/residents' }, { label: 'Hồ sơ cư dân' }]} />
        <Panel>
          <div className="bm-level-empty">Không tìm thấy cư dân.</div>
        </Panel>
      </div>
    )
  }

  return (
    <div>
      <HierarchyBar
        items={[
          { label: 'Cư dân', to: '/admin/residents' },
          ...(resident?.householdId
            ? [{ label: `Hộ ${resident.householdCode || ''}`.trim(), to: `/admin/residents/households/${resident.householdId}` }]
            : []),
          { label: resident?.fullName ?? 'Hồ sơ cư dân' },
        ]}
      />
      <PageHeader
        title={resident?.fullName ?? 'Hồ sơ cư dân'}
        subtitle={resident ? `${resident.residentCode}${resident.apartmentCode ? ` · Căn hộ ${resident.apartmentCode}` : ''}` : undefined}
        actions={
          <Space>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() =>
                resident?.householdId
                  ? navigate(`/admin/residents/households/${resident.householdId}`)
                  : navigate('/admin/residents')
              }
            >
              {resident?.householdId ? 'Về hộ gia đình' : 'Danh sách hộ'}
            </Button>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            {resident?.status === 'ACTIVE' ? (
              <Button danger loading={moving} onClick={confirmMoveOut}>Chuyển đi</Button>
            ) : null}
          </Space>
        }
      />

      {resident ? (
        <>
          <div className="bm-detail-stats" style={{ marginBottom: 16 }}>
            <div className="bm-detail-stat">
              <span>Trạng thái</span>
              <strong><StatusTag status={resident.status} /></strong>
            </div>
            <div className="bm-detail-stat">
              <span>Quan hệ với chủ hộ</span>
              <strong>{relationshipLabels[resident.relationshipToHead] ?? resident.relationshipToHead}</strong>
            </div>
            <div className="bm-detail-stat">
              <span>Loại cư trú</span>
              <strong>{residenceTypeLabels[resident.residenceType] ?? resident.residenceType}</strong>
            </div>
            <div className="bm-detail-stat">
              <span>Căn hộ</span>
              <strong>{resident.apartmentCode || '—'}</strong>
            </div>
          </div>

          <Panel noPadding>
            <Tabs
              className="bm-detail-tabs"
              style={{ padding: '0 16px' }}
              items={[
                {
                  key: 'info',
                  label: 'Thông tin cá nhân',
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      <DetailStats
                        items={[
                          { label: 'Mã cư dân', value: resident.residentCode },
                          { label: 'Hộ gia đình', value: resident.householdCode || '—' },
                          { label: 'Căn hộ', value: resident.apartmentCode || '—' },
                          { label: 'Cư trú', value: residenceTypeLabels[resident.residenceType] ?? resident.residenceType },
                        ]}
                      />
                      <DetailGrid
                        items={[
                          { label: 'Họ và tên', value: resident.fullName },
                          { label: 'Ngày sinh', value: resident.dob ? date(resident.dob) : '—' },
                          { label: 'Giới tính', value: resident.gender ? genderLabels[resident.gender] ?? resident.gender : '—' },
                          { label: 'CCCD/CMND', value: resident.idNumber },
                          { label: 'Điện thoại', value: resident.phone },
                          { label: 'Email', value: resident.email },
                          { label: 'Quan hệ với chủ hộ', value: relationshipLabels[resident.relationshipToHead] ?? resident.relationshipToHead },
                          { label: 'Trạng thái', value: statusLabels[resident.status] ?? resident.status },
                          { label: 'Căn hộ liên quan', value: resident.relatedApartments },
                          { label: 'Tạo lúc', value: dateTime(resident.createdAt) },
                        ]}
                      />
                    </div>
                  ),
                },
                {
                  key: 'relations',
                  label: `Quan hệ căn hộ (${relations?.length ?? 0})`,
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      {relations?.length ? (
                        <div className="bm-detail-list">
                          {relations.map((relation) => (
                            <div className="bm-detail-line" key={relation.id}>
                              <div>
                                <strong>{relation.apartmentCode}</strong>
                                <div>
                                  <span>
                                    {relationshipLabels[relation.relationshipType] ?? relation.relationshipType} · Từ {date(relation.startDate)}
                                    {relation.endDate ? ` đến ${date(relation.endDate)}` : ''}
                                  </span>
                                </div>
                              </div>
                              <StatusTag status={relation.status} />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bm-level-empty" style={{ marginTop: 12 }}>Cư dân chưa có quan hệ căn hộ nào.</div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'changes',
                  label: `Biến động (${changes?.length ?? 0})`,
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      {changes?.length ? (
                        <div className="bm-detail-list">
                          {changes.map((change) => (
                            <div className="bm-detail-line" key={change.id}>
                              <div>
                                <strong>{changeTypeLabels[change.changeType] ?? change.changeType}</strong>
                                <div>
                                  <span>
                                    {date(change.changeDate)}
                                    {change.fromHouseholdCode ? ` · Từ hộ ${change.fromHouseholdCode}` : ''}
                                    {change.toHouseholdCode ? ` → hộ ${change.toHouseholdCode}` : ''}
                                    {change.note ? ` · ${change.note}` : ''}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bm-level-empty" style={{ marginTop: 12 }}>Chưa có biến động cư dân.</div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'registrations',
                  label: `Tạm trú / tạm vắng (${registrations?.length ?? 0})`,
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      {registrations?.length ? (
                        <div className="bm-detail-list">
                          {registrations.map((item) => (
                            <div className="bm-detail-line" key={item.id}>
                              <div>
                                <strong>{registrationTypeLabels[item.registrationType] ?? item.registrationType}</strong>
                                <div>
                                  <span>
                                    {date(item.startDate)}{item.endDate ? ` → ${date(item.endDate)}` : ''} · {item.otherAddress}
                                    {item.reason ? ` · ${item.reason}` : ''}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bm-level-empty" style={{ marginTop: 12 }}>Chưa có đăng ký tạm trú / tạm vắng.</div>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </Panel>
        </>
      ) : null}
    </div>
  )
}
