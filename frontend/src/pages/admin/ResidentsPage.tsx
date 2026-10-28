import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { App as AntApp, Button, DatePicker, Input, Modal, Select, Space } from 'antd'
import { DownloadOutlined, EditOutlined, ExportOutlined, PlusOutlined, UserDeleteOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, exportCsv, relationshipLabels } from '../../lib/format'
import type { Apartment, Resident } from '../../types'

export function ResidentsPage() {
  const { user } = useAuth()
  const { buildings, buildingId, setBuildingId } = useUi()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { message, modal } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Resident[]>('/residents')
  const { data: apartments } = useFetch<Apartment[]>('/apartments')
  const [search, setSearch] = useState('')
  const [relationship, setRelationship] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [apartmentId, setApartmentId] = useState<number | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Resident | null>(null)
  const [saving, setSaving] = useState(false)
  const [moveOut, setMoveOut] = useState<Resident | null>(null)
  const [moveOutDate, setMoveOutDate] = useState<Dayjs>(dayjs())

  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  useEffect(() => {
    setRelationship(params.get('relationship') ?? undefined)
    setStatus(params.get('status') ?? undefined)
    const apt = params.get('apartmentId')
    setApartmentId(apt ? Number(apt) : undefined)
  }, [params])

  const apartmentOptions = useMemo(
    () =>
      (apartments ?? [])
        .filter((item) => !buildingId || item.buildingId === buildingId)
        .map((item) => ({ label: `${item.code} · ${item.buildingCode} · Tầng ${item.floorNumber}`, value: item.id })),
    [apartments, buildingId],
  )

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (resident) =>
          (!buildingId ||
            (apartments ?? []).some(
              (apartment) => apartment.id === resident.apartmentId && apartment.buildingId === buildingId,
            )) &&
          (!relationship || resident.relationship === relationship) &&
          (!status || resident.status === status) &&
          (!apartmentId || resident.apartmentId === apartmentId) &&
          (!search ||
            resident.fullName.toLowerCase().includes(search.toLowerCase()) ||
            resident.code.toLowerCase().includes(search.toLowerCase()) ||
            resident.phone?.includes(search)),
      ),
    [data, buildingId, apartments, relationship, status, apartmentId, search],
  )

  const fields: FieldDef[] = [
    { name: 'code', label: 'Mã cư dân', placeholder: 'Để trống để tự sinh' },
    { name: 'fullName', label: 'Họ tên', required: true, placeholder: 'Nguyễn Văn An' },
    { name: 'phone', label: 'Số điện thoại', placeholder: '0901234567' },
    { name: 'email', label: 'Email', type: 'email', placeholder: 'email@example.com' },
    {
      name: 'apartmentId',
      label: 'Căn hộ',
      type: 'select',
      options: apartmentOptions,
      fullWidth: true,
      placeholder: 'Chọn căn hộ liên kết',
    },
    {
      name: 'relationship',
      label: 'Quan hệ với căn hộ',
      type: 'select',
      required: true,
      options: Object.entries(relationshipLabels).map(([value, label]) => ({ value, label })),
    },
    { name: 'startDate', label: 'Ngày bắt đầu cư trú', type: 'date', required: true },
    { name: 'endDate', label: 'Ngày kết thúc', type: 'date' },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      required: true,
      options: [
        { label: 'Đang cư trú', value: 'ACTIVE' },
        { label: 'Ngừng cư trú', value: 'INACTIVE' },
      ],
    },
  ]

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/residents/${editing.id}`, values)
        message.success('Cập nhật cư dân thành công')
      } else {
        await api.post('/residents', values)
        message.success('Thêm cư dân thành công')
      }
      setDrawerOpen(false)
      setEditing(null)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const confirmMoveOut = async () => {
    if (!moveOut) return
    try {
      await api.patch(`/residents/${moveOut.id}/move-out`, { endDate: moveOutDate.format('YYYY-MM-DD') })
      message.success('Đã ghi nhận chuyển đi. Lịch sử cư trú và hóa đơn được giữ nguyên.')
      setMoveOut(null)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const exportData = () => {
    exportCsv(
      'danh-sach-cu-dan.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã cư dân' },
        { key: 'fullName', label: 'Họ tên' },
        { key: 'phone', label: 'Điện thoại' },
        { key: 'email', label: 'Email' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'buildingCode', label: 'Tòa nhà' },
        { key: 'relationship', label: 'Quan hệ', format: (value) => relationshipLabels[String(value)] ?? String(value ?? '') },
        { key: 'startDate', label: 'Ngày bắt đầu' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  const clearQueryGuards = () => {
    setRelationship(undefined)
    setStatus(undefined)
    setApartmentId(undefined)
  }

  return (
    <>
      <PageHeader
        title={relationship === 'OWNER' ? 'Chủ sở hữu' : relationship === 'TENANT' ? 'Người thuê' : 'Quản lý cư dân'}
        subtitle="Quản lý hồ sơ cư dân, quan hệ với căn hộ và lịch sử cư trú."
        actions={
          <>
            {canWrite ? (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditing(null)
                  setDrawerOpen(true)
                }}
              >
                Thêm cư dân
              </Button>
            ) : null}
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất Excel
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm tên, mã cư dân hoặc số điện thoại"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            style={{ width: 160 }}
            value={buildingId ?? 'ALL'}
            onChange={(value) => setBuildingId(value === 'ALL' ? null : Number(value))}
            options={[
              { label: 'Tất cả tòa nhà', value: 'ALL' },
              ...buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
            ]}
          />
          <Select
            allowClear
            placeholder="Quan hệ"
            style={{ width: 150 }}
            value={relationship}
            onChange={(value) => {
              setRelationship(value)
              clearQueryGuards()
              setRelationship(value)
            }}
            options={Object.entries(relationshipLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 145 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang cư trú', value: 'ACTIVE' },
              { label: 'Ngừng cư trú', value: 'INACTIVE' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} cư dân</span>
        </div>

        <DataTable<Resident>
          columns={[
            { title: 'Mã', dataIndex: 'code', width: 90, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Họ tên', dataIndex: 'fullName', width: 180 },
            { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 100 },
            { title: 'Tòa', dataIndex: 'buildingCode', width: 70 },
            {
              title: 'Quan hệ',
              dataIndex: 'relationship',
              width: 120,
              render: (value) => relationshipLabels[value] ?? value ?? '—',
            },
            { title: 'Bắt đầu cư trú', dataIndex: 'startDate', width: 130, render: (value) => date(value) },
            { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 110,
                    align: 'center' as const,
                    render: (_: unknown, record: Resident) => (
                      <Space size={2} onClick={(event) => event.stopPropagation()}>
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => {
                            setEditing(record)
                            setDrawerOpen(true)
                          }}
                        />
                        <Button
                          type="text"
                          size="small"
                          icon={<UserDeleteOutlined />}
                          onClick={() => {
                            setMoveOut(record)
                            setMoveOutDate(dayjs())
                          }}
                        />
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
          data={filtered}
          loading={loading}
          onRow={(record) => ({ onClick: () => navigate(`/admin/residents/${record.id}`) })}
          emptyText="Không có cư dân phù hợp"
        />
        {apartmentId ? (
          <div style={{ paddingTop: 10 }}>
            <Button size="small" type="link" onClick={() => setApartmentId(undefined)}>
              Bỏ lọc theo căn hộ
            </Button>
          </div>
        ) : null}
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật ${editing.fullName}` : 'Thêm cư dân'}
        fields={fields}
        initialValues={
          editing
            ? { ...editing }
            : { relationship: 'OWNER', status: 'ACTIVE', startDate: dayjs().format('YYYY-MM-DD') }
        }
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
        width={540}
      />

      <Modal
        open={!!moveOut}
        title="Ghi nhận chuyển đi"
        okText="Xác nhận chuyển đi"
        cancelText="Hủy"
        onCancel={() => setMoveOut(null)}
        onOk={confirmMoveOut}
        okButtonProps={{ danger: true }}
      >
        <div className="bm-stack">
          <p style={{ margin: 0, fontSize: 12 }}>
            Kết thúc thời gian cư trú của <strong>{moveOut?.fullName}</strong> tại căn hộ{' '}
            <strong>{moveOut?.apartmentCode}</strong>. Hồ sơ, hóa đơn và giao dịch lịch sử sẽ được giữ nguyên.
          </p>
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Ngày kết thúc cư trú
            </div>
            <DatePicker style={{ width: '100%' }} value={moveOutDate} onChange={(value) => value && setMoveOutDate(value)} format="DD/MM/YYYY" />
          </div>
        </div>
      </Modal>
    </>
  )
}
