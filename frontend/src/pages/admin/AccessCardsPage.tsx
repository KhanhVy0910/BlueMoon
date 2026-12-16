import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  App as AntApp,
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Tag,
  Upload,
} from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  DownloadOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UploadOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailGrid, DetailLayer, DetailTabs } from '../../components/DetailLayer'
import { ApartmentCascade } from '../../components/ApartmentCascade'
import { emptyLocation, type LocationValue } from '../../components/LocationFilter'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useFetch, useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { date, dateTime, usageTypeLabels } from '../../lib/format'
import type { AccessCard, CardAssignment, CardRequest, VehicleRegistration } from '../../types'

interface CardCapacity {
  apartmentId: number
  apartmentCode: string
  elevatorLimit: number
  elevatorUsed: number
  vehicleLimit: number
  vehicleUsed: number
  primaryResidentId?: number | null
  primaryResidentName?: string
}

interface CardImportResult {
  created: number
  updated: number
  assigned: number
  skipped: number
  errors: string[]
  total: number
}

const fulfillmentLabels: Record<string, string> = {
  PENDING_PHYSICAL: 'Chờ kế toán xác nhận thẻ vật lý',
  READY_FOR_PICKUP: 'Sẵn sàng nhận thẻ',
  ACTIVE: 'Đã giao / Đang hoạt động',
  CANCELLED: 'Đã hủy',
}

const requestStatusLabels: Record<string, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Đã từ chối',
  CANCELLED: 'Đã hủy',
}

export function AccessCardsPage() {
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const isAccountant = user?.role === 'ACCOUNTANT'

  const { data: cards, loading: cardsLoading, reload: reloadCards } = useFetch<AccessCard[]>('/access-cards')
  const { data: assignments, loading: assignmentsLoading, reload: reloadAssignments } = useFetch<CardAssignment[]>('/card-assignments')
  const { data: pendingRequests, reload: reloadRequests } = useFetch<CardRequest[]>(
    isAdmin ? '/card-requests?status=PENDING' : null,
  )
  const activeRegistrations = useLookup<VehicleRegistration>('/vehicle-registrations?status=ACTIVE')

  const [typeFilter, setTypeFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [taskFilter, setTaskFilter] = useState('PENDING_PHYSICAL')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AccessCard | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const [assignCard, setAssignCard] = useState<AccessCard | null>(null)
  const [assignLocation, setAssignLocation] = useState<LocationValue>(emptyLocation)
  const [capacity, setCapacity] = useState<CardCapacity | null>(null)
  const [capacityLoading, setCapacityLoading] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [assignForm] = Form.useForm()

  const [detail, setDetail] = useState<AccessCard | null>(null)
  const [rejectRequest, setRejectRequest] = useState<CardRequest | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [acting, setActing] = useState<number | null>(null)

  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [duplicateMode, setDuplicateMode] = useState<'skip' | 'overwrite'>('skip')
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<CardImportResult | null>(null)

  const reload = () => {
    reloadCards()
    reloadAssignments()
    if (isAdmin) reloadRequests()
  }

  useEffect(() => {
    if (!assignLocation.apartmentId) {
      setCapacity(null)
      return
    }
    let alive = true
    setCapacityLoading(true)
    api
      .get<CardCapacity>('/access-cards/capacity', { params: { apartmentId: assignLocation.apartmentId } })
      .then((response) => {
        if (alive) setCapacity(response.data)
      })
      .catch(() => {
        if (alive) setCapacity(null)
      })
      .finally(() => {
        if (alive) setCapacityLoading(false)
      })
    return () => {
      alive = false
    }
  }, [assignLocation.apartmentId])

  const counts = useMemo(() => {
    const list = cards ?? []
    return {
      ALL: list.length,
      VEHICLE: list.filter((card) => (card.cardType ?? 'ELEVATOR') === 'VEHICLE').length,
      ELEVATOR: list.filter((card) => (card.cardType ?? 'ELEVATOR') === 'ELEVATOR').length,
    }
  }, [cards])

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (cards ?? []).filter((card) => {
      if (typeFilter !== 'ALL' && (card.cardType ?? 'ELEVATOR') !== typeFilter) return false
      if (!text) return true
      return [
        card.cardCode,
        card.currentResidentName,
        card.currentApartmentCode,
        card.currentLicensePlate,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [cards, query, typeFilter])

  const tasks = useMemo(() => {
    return (assignments ?? []).filter((assignment) => {
      if (taskFilter === 'ALL') return true
      return assignment.fulfillmentStatus === taskFilter || (!assignment.fulfillmentStatus && taskFilter === 'ACTIVE')
    })
  }, [assignments, taskFilter])

  const history = useMemo(() => {
    if (!detail) return []
    return (assignments ?? []).filter((item) => item.cardId === detail.id)
  }, [assignments, detail])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ cardType: 'ELEVATOR', status: 'AVAILABLE' })
    setFormOpen(true)
  }

  const openEdit = (card: AccessCard) => {
    setEditing(card)
    form.setFieldsValue({
      cardCode: card.cardCode,
      cardType: card.cardType ?? 'ELEVATOR',
      status: card.status,
      note: card.note,
    })
    setFormOpen(true)
  }

  const submitCard = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editing) {
        await api.put(`/access-cards/${editing.id}`, {
          cardType: values.cardType,
          status: values.status,
          note: values.note,
        })
        message.success('Đã cập nhật thẻ')
      } else {
        await api.post('/access-cards', values)
        message.success('Đã thêm thẻ')
      }
      setFormOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const openAssign = (card: AccessCard) => {
    setAssignCard(card)
    setAssignLocation(emptyLocation)
    setCapacity(null)
    assignForm.resetFields()
    setAssigning(false)
  }

  const submitAssign = async () => {
    if (!assignCard) return
    if (!assignLocation.apartmentId) {
      message.error('Chọn tòa nhà, tầng và căn hộ')
      return
    }
    const vehicleCard = (assignCard.cardType ?? 'ELEVATOR') === 'VEHICLE'
    try {
      const values = await assignForm.validateFields()
      if (vehicleCard && !values.vehicleRegistrationId) {
        message.error('Chọn xe đã đăng ký với căn hộ')
        return
      }
      if (capacity) {
        if (vehicleCard && capacity.vehicleUsed >= capacity.vehicleLimit) {
          message.error(`Căn hộ đã dùng hết số thẻ gửi xe (${capacity.vehicleUsed}/${capacity.vehicleLimit})`)
          return
        }
        if (!vehicleCard && capacity.elevatorUsed >= capacity.elevatorLimit) {
          message.error(`Căn hộ đã dùng hết số thẻ thang máy (${capacity.elevatorUsed}/${capacity.elevatorLimit})`)
          return
        }
      }
      setAssigning(true)
      await api.post('/card-assignments', {
        cardId: assignCard.id,
        apartmentId: assignLocation.apartmentId,
        usageType: vehicleCard ? 'PARKING' : 'ELEVATOR',
        vehicleRegistrationId: vehicleCard ? values.vehicleRegistrationId : null,
        note: values.note,
      })
      message.success('Đã tạo phân thẻ, chờ kế toán xác nhận thẻ vật lý')
      setAssignCard(null)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setAssigning(false)
    }
  }

  const endAssignment = async (card: AccessCard) => {
    if (!card.currentAssignmentId) return
    try {
      await api.patch(`/card-assignments/${card.currentAssignmentId}/end`, { endReason: 'RETURNED' })
      message.success('Đã thu hồi thẻ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const approveRequest = async (request: CardRequest) => {
    setActing(request.id)
    try {
      await api.patch(`/card-requests/${request.id}/approve`)
      message.success('Đã duyệt yêu cầu thẻ gửi xe')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setActing(null)
    }
  }

  const submitRejectRequest = async () => {
    if (!rejectRequest) return
    if (!rejectReason.trim()) {
      message.error('Nhập lý do từ chối')
      return
    }
    setActing(rejectRequest.id)
    try {
      await api.patch(`/card-requests/${rejectRequest.id}/reject`, { reason: rejectReason })
      message.success('Đã từ chối yêu cầu thẻ')
      setRejectRequest(null)
      setRejectReason('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setActing(null)
    }
  }

  const markPhysicalComplete = async (assignment: CardAssignment) => {
    setActing(assignment.id)
    try {
      await api.patch(`/card-assignments/${assignment.id}/physical-complete`)
      message.success('Đã xác nhận thẻ vật lý hoàn thành')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setActing(null)
    }
  }

  const markDelivered = async (assignment: CardAssignment) => {
    setActing(assignment.id)
    try {
      await api.patch(`/card-assignments/${assignment.id}/deliver`)
      message.success('Đã xác nhận giao thẻ')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setActing(null)
    }
  }

  const openImport = () => {
    setImportFile(null)
    setImportResult(null)
    setDuplicateMode('skip')
    setImportOpen(true)
  }

  const downloadTemplate = async () => {
    try {
      const response = await api.get('/import/template', { params: { type: 'access-cards' }, responseType: 'blob' })
      const url = URL.createObjectURL(response.data as Blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'mau-nhap-the.xlsx'
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const submitImport = async () => {
    if (!importFile) {
      message.error('Chọn file Excel cần nhập')
      return
    }
    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', importFile)
      const response = await api.post<CardImportResult>('/import/access-cards', formData, {
        params: { overwrite: duplicateMode === 'overwrite' },
      })
      setImportResult(response.data)
      message.success(
        `Đã nhập thẻ: ${response.data.created} mới, ${response.data.updated} cập nhật, ${response.data.assigned} phân thẻ, ${response.data.skipped} bỏ qua`,
      )
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setImporting(false)
    }
  }

  const assignVehicleCard = (assignCard?.cardType ?? 'ELEVATOR') === 'VEHICLE'
  const apartmentRegistrations = useMemo(
    () => activeRegistrations.filter((registration) => registration.apartmentId === assignLocation.apartmentId),
    [activeRegistrations, assignLocation.apartmentId],
  )

  const taskTitle = isAccountant
    ? 'Thẻ - Xác nhận thẻ vật lý'
    : 'Thẻ'
  const taskSubtitle = isAccountant
    ? 'Xử lý task thẻ vật lý và xác nhận giao thẻ cho cư dân'
    : 'Quản lý thẻ thang máy, thẻ xe, duyệt yêu cầu và theo dõi trạng thái cấp thẻ'

  return (
    <div>
      <PageHeader
        title={taskTitle}
        subtitle={taskSubtitle}
        actions={
          <Space>
            {isAdmin ? (
              <>
                <Button icon={<UploadOutlined />} onClick={openImport}>Nhập Excel</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm thẻ</Button>
              </>
            ) : null}
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
          </Space>
        }
      />

      {isAdmin && pendingRequests?.length ? (
        <Panel
          title={`Yêu cầu thẻ gửi xe chờ duyệt (${pendingRequests.length})`}
          subtitle="Duyệt yêu cầu: hệ thống tự lấy thẻ AVAILABLE đầu tiên trong kho; nếu hết thẻ sẽ báo lỗi"
        >
          <div className="bm-operation-list">
            {pendingRequests.map((request) => (
              <div className="bm-operation-row" key={request.id}>
                <div>
                  <div className="bm-operation-title">
                    {request.licensePlate} · Căn hộ {request.apartmentCode}
                  </div>
                  <div className="bm-operation-meta">
                    {request.residentName}
                    {request.createdAt ? ` · ${dateTime(request.createdAt)}` : ''}
                    {request.note ? ` · ${request.note}` : ''}
                  </div>
                </div>
                <Space size={6}>
                  <Button
                    size="small"
                    type="primary"
                    icon={<CheckOutlined />}
                    loading={acting === request.id}
                    onClick={() => approveRequest(request)}
                  >
                    Duyệt
                  </Button>
                  <Button
                    size="small"
                    danger
                    icon={<CloseOutlined />}
                    disabled={acting === request.id}
                    onClick={() => {
                      setRejectRequest(request)
                      setRejectReason('')
                    }}
                  >
                    Từ chối
                  </Button>
                </Space>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {isAccountant ? (
        <>
          <div className="bm-toolbar">
            <Segmented
              value={taskFilter}
              onChange={(value) => setTaskFilter(String(value))}
              options={[
                { label: 'Chờ xác nhận thẻ vật lý', value: 'PENDING_PHYSICAL' },
                { label: 'Sẵn sàng giao thẻ', value: 'READY_FOR_PICKUP' },
                { label: 'Đã giao / Đang hoạt động', value: 'ACTIVE' },
                { label: 'Tất cả', value: 'ALL' },
              ]}
            />
          </div>
          <Panel noPadding>
            <DataTable<CardAssignment>
              rowKey="id"
              columns={[
                { title: 'Mã thẻ', dataIndex: 'cardCode', key: 'cardCode' },
                { title: 'Loại', dataIndex: 'usageType', key: 'usageType', render: (value: string) => usageTypeLabels[value] ?? value },
                { title: 'Cư dân', dataIndex: 'residentName', key: 'residentName' },
                { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
                { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate', render: (value: string) => value || '—' },
                { title: 'Cấp lúc', dataIndex: 'issuedAt', key: 'issuedAt', render: (value: string) => dateTime(value) },
                {
                  title: 'Trạng thái',
                  key: 'fulfillmentStatus',
                  render: (_: unknown, record: CardAssignment) => (
                    <Tag color={record.fulfillmentStatus === 'ACTIVE' || !record.fulfillmentStatus ? 'success' : record.fulfillmentStatus === 'READY_FOR_PICKUP' ? 'processing' : 'warning'} style={{ marginInlineEnd: 0 }}>
                      {fulfillmentLabels[record.fulfillmentStatus ?? 'ACTIVE'] ?? record.fulfillmentStatus}
                    </Tag>
                  ),
                },
                {
                  title: '',
                  key: 'actions',
                  width: 230,
                  render: (_: unknown, record: CardAssignment) => {
                    if (record.endedAt) return null
                    if (record.fulfillmentStatus === 'PENDING_PHYSICAL') {
                      return (
                        <Button
                          size="small"
                          type="primary"
                          loading={acting === record.id}
                          onClick={() => markPhysicalComplete(record)}
                        >
                          Xác nhận thẻ vật lý hoàn thành
                        </Button>
                      )
                    }
                    if (record.fulfillmentStatus === 'READY_FOR_PICKUP') {
                      return (
                        <Button
                          size="small"
                          type="primary"
                          loading={acting === record.id}
                          onClick={() => markDelivered(record)}
                        >
                          Xác nhận đã giao thẻ
                        </Button>
                      )
                    }
                    return null
                  },
                },
              ]}
              data={tasks}
              loading={assignmentsLoading}
              pagination={{ pageSize: 10 }}
            />
          </Panel>
        </>
      ) : (
        <>
          <div className="bm-toolbar">
            <Segmented
              value={typeFilter}
              onChange={(value) => setTypeFilter(String(value))}
              options={[
                { label: `Tất cả (${counts.ALL})`, value: 'ALL' },
                { label: `Thẻ xe (${counts.VEHICLE})`, value: 'VEHICLE' },
                { label: `Thẻ thang máy (${counts.ELEVATOR})`, value: 'ELEVATOR' },
              ]}
            />
            <div className="bm-toolbar-right">
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="Tìm mã thẻ, cư dân, căn hộ..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                style={{ width: 250 }}
              />
            </div>
          </div>

          <Panel noPadding>
            <DataTable<AccessCard>
              columns={[
                { title: 'Mã thẻ', dataIndex: 'cardCode', key: 'cardCode' },
                {
                  title: 'Loại thẻ',
                  dataIndex: 'cardType',
                  key: 'cardType',
                  render: (value: string) => (
                    <span className={`bm-card-type ${value === 'VEHICLE' ? 'is-vehicle' : 'is-elevator'}`}>
                      {value === 'VEHICLE' ? 'Thẻ xe' : 'Thẻ thang máy'}
                    </span>
                  ),
                },
                {
                  title: 'Trạng thái thẻ',
                  key: 'status',
                  render: (_: unknown, record: AccessCard) => (
                    <Space size={4} wrap>
                      <StatusTag status={record.status} />
                      {record.currentFulfillmentStatus ? (
                        <Tag color={record.currentFulfillmentStatus === 'ACTIVE' ? 'success' : record.currentFulfillmentStatus === 'READY_FOR_PICKUP' ? 'processing' : 'warning'} style={{ marginInlineEnd: 0 }}>
                          {fulfillmentLabels[record.currentFulfillmentStatus] ?? record.currentFulfillmentStatus}
                        </Tag>
                      ) : null}
                    </Space>
                  ),
                },
                { title: 'Người dùng hiện tại', dataIndex: 'currentResidentName', key: 'currentResidentName', render: (value: string) => value || '—' },
                { title: 'Căn hộ', dataIndex: 'currentApartmentCode', key: 'currentApartmentCode', render: (value: string) => value || '—' },
                {
                  title: 'Thẻ xe',
                  dataIndex: 'currentLicensePlate',
                  key: 'currentLicensePlate',
                  render: (value: string, record: AccessCard) =>
                    value ? `${value}${record.currentUsageType ? ` · ${usageTypeLabels[record.currentUsageType] ?? record.currentUsageType}` : ''}` : '—',
                },
                {
                  title: '',
                  key: 'actions',
                  width: 230,
                  render: (_: unknown, record: AccessCard) => (
                    <Space size={4}>
                      <Button size="small" type="link" onClick={(event) => { event.stopPropagation(); openEdit(record) }}>Sửa</Button>
                      {record.status === 'AVAILABLE' ? (
                        <Button size="small" type="link" onClick={(event) => { event.stopPropagation(); openAssign(record) }}>Phân thẻ</Button>
                      ) : null}
                      {record.currentAssignmentId ? (
                        <Popconfirm
                          title="Thu hồi thẻ này?"
                          okText="Thu hồi"
                          cancelText="Hủy"
                          onConfirm={() => endAssignment(record)}
                        >
                          <Button size="small" type="link" danger onClick={(event) => event.stopPropagation()}>Thu hồi</Button>
                        </Popconfirm>
                      ) : null}
                    </Space>
                  ),
                },
              ]}
              data={filtered}
              loading={cardsLoading}
              onRow={(record) => ({
                style: { cursor: 'pointer' },
                onClick: (event) => {
                  const target = event.target as HTMLElement
                  if (target.closest('button, a, input, .ant-popconfirm')) return
                  setDetail(record)
                },
              })}
            />
          </Panel>
        </>
      )}

      <DetailLayer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Thẻ ${detail.cardCode}` : ''}
        subtitle={detail ? (detail.cardType === 'VEHICLE' ? 'Thẻ xe' : 'Thẻ thang máy') : undefined}
        status={detail ? <StatusTag status={detail.status} /> : undefined}
        width={560}
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setDetail(null)}>Đóng</Button>
            {detail && isAdmin && detail.status === 'AVAILABLE' ? (
              <Button
                type="primary"
                onClick={() => {
                  const target = detail
                  setDetail(null)
                  openAssign(target)
                }}
              >
                Phân thẻ
              </Button>
            ) : null}
          </Space>
        }
      >
        {detail ? (
          <DetailTabs
            items={[
              {
                key: 'info',
                label: 'Thông tin thẻ',
                children: (
                  <DetailGrid
                    items={[
                      { label: 'Mã thẻ', value: detail.cardCode },
                      { label: 'Loại thẻ', value: detail.cardType === 'VEHICLE' ? 'Thẻ xe' : 'Thẻ thang máy' },
                      { label: 'Trạng thái', value: detail.status },
                      { label: 'Người dùng hiện tại', value: detail.currentResidentName || '—' },
                      { label: 'Căn hộ', value: detail.currentApartmentCode || '—' },
                      { label: 'Biển số', value: detail.currentLicensePlate || '—' },
                      { label: 'Mục đích', value: detail.currentUsageType ? usageTypeLabels[detail.currentUsageType] ?? detail.currentUsageType : '—' },
                      { label: 'Trạng thái cấp phát', value: detail.currentFulfillmentStatus ? fulfillmentLabels[detail.currentFulfillmentStatus] ?? detail.currentFulfillmentStatus : '—' },
                      { label: 'Ghi chú', value: detail.note },
                      { label: 'Tạo lúc', value: dateTime(detail.createdAt) },
                    ]}
                  />
                ),
              },
              {
                key: 'history',
                label: `Lịch sử phân thẻ (${history.length})`,
                children: history.length ? (
                  <div className="bm-detail-list">
                    {history.map((item) => (
                      <div className="bm-detail-line" key={item.id}>
                        <div>
                          <strong>{item.residentName}{item.apartmentCode ? ` · Căn ${item.apartmentCode}` : ''}</strong>
                          <div>
                            <span>
                              {usageTypeLabels[item.usageType] ?? item.usageType}
                              {item.licensePlate ? ` · ${item.licensePlate}` : ''}
                              {' · '}Từ {date(item.issuedAt)}
                              {item.endedAt ? ` → ${date(item.endedAt)}` : ''}
                            </span>
                          </div>
                          <div>
                            <span>{fulfillmentLabels[item.fulfillmentStatus ?? 'ACTIVE'] ?? item.fulfillmentStatus}</span>
                          </div>
                        </div>
                        <StatusTag status={item.endedAt ? 'ENDED' : item.fulfillmentStatus === 'ACTIVE' ? 'ACTIVE' : 'PENDING'} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bm-level-empty">Thẻ chưa được phân lần nào.</div>
                ),
              },
            ]}
          />
        ) : null}
      </DetailLayer>

      <Modal
        open={formOpen}
        title={editing ? 'Sửa thẻ' : 'Thêm thẻ'}
        onCancel={() => setFormOpen(false)}
        onOk={submitCard}
        confirmLoading={saving}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="cardCode" label="Mã thẻ" rules={[{ required: true, message: 'Nhập mã thẻ' }]}>
            <Input disabled={Boolean(editing)} placeholder="Ví dụ: CARD-0021" />
          </Form.Item>
          <Form.Item name="cardType" label="Loại thẻ" rules={[{ required: true }]}>
            <Select
              options={[
                { label: 'Thẻ thang máy', value: 'ELEVATOR' },
                { label: 'Thẻ xe', value: 'VEHICLE' },
              ]}
            />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select
              options={[
                { label: 'Sẵn sàng', value: 'AVAILABLE' },
                { label: 'Đang sử dụng', value: 'ACTIVE' },
                { label: 'Tạm khóa', value: 'BLOCKED' },
                { label: 'Báo mất', value: 'LOST' },
                { label: 'Ngừng dùng', value: 'RETIRED' },
              ]}
            />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!assignCard}
        title={assignCard ? `Phân thẻ ${assignCard.cardCode} (${assignCard.cardType === 'VEHICLE' ? 'Thẻ xe' : 'Thẻ thang máy'})` : 'Phân thẻ'}
        onCancel={() => setAssignCard(null)}
        onOk={submitAssign}
        confirmLoading={assigning}
        okText="Phân thẻ"
        cancelText="Hủy"
        width={620}
      >
        <Form form={assignForm} layout="vertical">
          <div style={{ marginBottom: 12 }}>
            <div className="bm-field-label" style={{ marginBottom: 6 }}>Chọn căn hộ</div>
            <ApartmentCascade value={assignLocation} onChange={setAssignLocation} />
          </div>

          {capacity ? (
            <div className="bm-assign-capacity">
              {assignVehicleCard ? (
                <>
                  <div>
                    Thẻ gửi xe: <strong>{capacity.vehicleUsed}/{capacity.vehicleLimit}</strong> (giới hạn theo số xe đăng ký với căn hộ)
                  </div>
                  {capacity.vehicleUsed >= capacity.vehicleLimit ? (
                    <div className="is-error"><WarningOutlined /> Căn hộ đã dùng hết số thẻ gửi xe</div>
                  ) : null}
                </>
              ) : (
                <>
                  <div>
                    Thẻ thang máy: <strong>{capacity.elevatorUsed}/{capacity.elevatorLimit}</strong> (theo cư dân ACTIVE trong hộ + chủ hộ)
                  </div>
                  <div>
                    Người nhận mặc định: <strong>{capacity.primaryResidentName || 'Chưa có cư dân'}</strong>
                  </div>
                  {capacity.elevatorUsed >= capacity.elevatorLimit ? (
                    <div className="is-error"><WarningOutlined /> Căn hộ đã dùng hết số thẻ thang máy</div>
                  ) : null}
                </>
              )}
            </div>
          ) : assignLocation.apartmentId && capacityLoading ? (
            <div className="bm-assign-capacity">Đang kiểm tra giới hạn thẻ...</div>
          ) : null}

          {assignVehicleCard ? (
            assignLocation.apartmentId ? (
              apartmentRegistrations.length ? (
                <Form.Item
                  name="vehicleRegistrationId"
                  label="Chọn xe đăng ký với căn hộ"
                  rules={[{ required: true, message: 'Chọn xe đã đăng ký với căn hộ' }]}
                >
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Chọn xe"
                    options={apartmentRegistrations.map((registration) => ({
                      label: `${registration.licensePlate} · ${registration.residentName}`,
                      value: registration.id,
                    }))}
                  />
                </Form.Item>
              ) : (
                <div className="bm-assign-capacity">
                  <div className="is-error">
                    <WarningOutlined /> Căn hộ chưa có xe đăng ký. Vui lòng thêm phương tiện trước.
                  </div>
                  <Button
                    size="small"
                    onClick={() => {
                      setAssignCard(null)
                      navigate('/admin/vehicles')
                    }}
                  >
                    Sang trang Phương tiện
                  </Button>
                </div>
              )
            ) : null
          ) : null}

          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!rejectRequest}
        title={rejectRequest ? `Từ chối yêu cầu thẻ gửi xe ${rejectRequest.licensePlate}` : 'Từ chối yêu cầu'}
        onCancel={() => setRejectRequest(null)}
        onOk={submitRejectRequest}
        confirmLoading={acting === rejectRequest?.id}
        okText="Từ chối"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
      >
        <Input.TextArea
          rows={3}
          placeholder="Lý do từ chối"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
        />
      </Modal>

      <Modal
        open={importOpen}
        title="Nhập thẻ từ Excel"
        onCancel={() => setImportOpen(false)}
        onOk={submitImport}
        confirmLoading={importing}
        okText="Bắt đầu nhập"
        cancelText="Đóng"
        width={640}
      >
        <div className="bm-import-box">
          <div className="bm-import-steps">
            <div>File Excel (.xlsx/.csv) sheet <strong>The</strong> gồm các cột:</div>
            <ul>
              <li>cardCode, cardType (ELEVATOR/VEHICLE), status, buildingCode, floorNumber, apartmentCode, licensePlate, usageType, note</li>
              <li>Nếu có apartmentCode: hệ thống phân thẻ luôn (thẻ xe cần licensePlate của xe ACTIVE thuộc căn hộ) và kiểm tra giới hạn.</li>
              <li>Mọi thẻ/phân thẻ mới nhập đều ở trạng thái chờ kế toán xác nhận thẻ vật lý.</li>
            </ul>
          </div>
          <Space wrap>
            <span className="bm-field-label" style={{ marginBottom: 0 }}>Khi trùng mã thẻ:</span>
            <Segmented
              value={duplicateMode}
              onChange={(value) => setDuplicateMode(value as 'skip' | 'overwrite')}
              options={[
                { label: 'Bỏ qua', value: 'skip' },
                { label: 'Ghi đè', value: 'overwrite' },
              ]}
            />
          </Space>
          <Space wrap>
            <Button icon={<DownloadOutlined />} onClick={downloadTemplate}>Tải file mẫu</Button>
            <Upload
              accept=".xlsx,.csv"
              showUploadList={false}
              beforeUpload={(file) => {
                setImportFile(file as File)
                setImportResult(null)
                return false
              }}
            >
              <Button icon={<UploadOutlined />}>Chọn file Excel</Button>
            </Upload>
            {importFile ? <span className="bm-import-file">{importFile.name}</span> : null}
          </Space>
          {importResult ? (
            <div className="bm-import-result">
              <div className="bm-import-summary">
                <span>{importResult.created} thẻ mới</span>
                <span>{importResult.updated} cập nhật</span>
                <span>{importResult.assigned} phân thẻ</span>
                <span>{importResult.skipped} bỏ qua do trùng</span>
                {importResult.errors.length ? (
                  <span className="is-error"><WarningOutlined /> {importResult.errors.length} lỗi</span>
                ) : null}
              </div>
              {importResult.errors.length ? (
                <ul className="bm-import-errors">
                  {importResult.errors.slice(0, 12).map((error) => <li key={error}>{error}</li>)}
                  {importResult.errors.length > 12 ? <li>…và {importResult.errors.length - 12} lỗi khác</li> : null}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  )
}
