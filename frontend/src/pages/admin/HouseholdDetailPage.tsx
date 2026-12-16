import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { App as AntApp, Button, Space, Tabs } from 'antd'
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { HierarchyBar } from '../../components/HierarchyBar'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { DetailGrid } from '../../components/DetailLayer'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import {
  dateTime,
  fullNameInitials,
  relationshipLabels,
  residenceTypeLabels,
  statusLabels,
} from '../../lib/format'
import type { Household, Resident } from '../../types'

export function HouseholdDetailPage() {
  const navigate = useNavigate()
  const { householdId } = useParams()
  const key = Number(householdId)
  const { message, modal } = AntApp.useApp()
  const { data: households, loading: householdLoading, reload: reloadHouseholds } = useFetch<Household[]>('/households')
  const { data: residents, loading: residentLoading, reload: reloadResidents } = useFetch<Resident[]>(
    `/residents?householdId=${key}`,
    [key],
  )
  const [closing, setClosing] = useState(false)

  const household = useMemo(() => (households ?? []).find((item) => item.id === key), [households, key])

  const activeCount = useMemo(() => (residents ?? []).filter((item) => item.status === 'ACTIVE').length, [residents])

  const closeHousehold = async () => {
    if (!household) return
    try {
      setClosing(true)
      await api.patch(`/households/${key}/close`)
      message.success('Đã đóng hộ gia đình')
      reloadHouseholds()
      reloadResidents()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setClosing(false)
    }
  }

  const confirmClose = () => {
    modal.confirm({
      title: 'Đóng hộ gia đình?',
      content: 'Các cư dân đang hoạt động sẽ được ghi nhận chuyển đi và căn hộ được giải phóng.',
      okText: 'Đóng hộ',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: closeHousehold,
    })
  }

  if (!household && !householdLoading) {
    return (
      <div>
        <HierarchyBar items={[{ label: 'Cư dân', to: '/admin/residents' }, { label: 'Hộ gia đình' }]} />
        <Panel>
          <div className="bm-level-empty">Không tìm thấy hộ gia đình.</div>
        </Panel>
      </div>
    )
  }

  return (
    <div>
      <HierarchyBar
        items={[
          { label: 'Cư dân', to: '/admin/residents' },
          { label: household ? `Hộ ${household.householdCode}` : 'Hộ gia đình' },
        ]}
      />
      <PageHeader
        title={household ? `Hộ ${household.householdCode}` : 'Hộ gia đình'}
        subtitle={household ? `Căn hộ ${household.apartmentCode || '—'} · Chủ hộ ${household.headName || 'Chưa có'}` : undefined}
        actions={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/residents')}>Danh sách hộ</Button>
            <Button icon={<ReloadOutlined />} onClick={() => { reloadHouseholds(); reloadResidents() }}>Làm mới</Button>
            {household?.status === 'ACTIVE' ? (
              <Button danger loading={closing} onClick={confirmClose}>Đóng hộ</Button>
            ) : null}
          </Space>
        }
      />

      {household ? (
        <>
          <div className="bm-finance-kpis">
            <KpiCard label="Thành viên" value={residents?.length ?? 0} sub="Trong hộ" icon={<ArrowLeftOutlined />} tone="blue" loading={residentLoading} />
            <KpiCard label="Đang hoạt động" value={activeCount} sub="Cư dân đang cư trú" icon={<ArrowLeftOutlined />} tone="green" loading={residentLoading} />
            <KpiCard
              label="Căn hộ"
              value={household.apartmentCode || '—'}
              sub="Xem chi tiết căn hộ"
              icon={<ArrowLeftOutlined />}
              tone="teal"
              loading={householdLoading}
              onClick={() => household.apartmentId && navigate(`/admin/apartments/${household.apartmentId}`)}
            />
          </div>

          <Panel noPadding>
            <Tabs
              className="bm-detail-tabs"
              style={{ padding: '0 16px' }}
              items={[
                {
                  key: 'members',
                  label: `Thành viên (${residents?.length ?? 0})`,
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
                          Hộ chưa có thành viên nào.
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'info',
                  label: 'Thông tin hộ',
                  children: (
                    <div style={{ paddingBottom: 16 }}>
                      <DetailGrid
                        items={[
                          { label: 'Mã hộ', value: household.householdCode },
                          { label: 'Căn hộ', value: household.apartmentCode },
                          { label: 'Chủ hộ', value: household.headName || '—' },
                          { label: 'Trạng thái', value: statusLabels[household.status] ?? household.status },
                          { label: 'Số thành viên', value: household.memberCount ?? residents?.length ?? 0 },
                          { label: 'Tạo lúc', value: dateTime(household.createdAt) },
                        ]}
                      />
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
