import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntApp, Button, Drawer, Input, Select, Space } from 'antd'
import { EditOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { compactMoney, number } from '../../lib/format'
import type { Apartment, Floor } from '../../types'

export function FloorsPage() {
  const { user } = useAuth()
  const { buildings, buildingId, setBuildingId } = useUi()
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Floor[]>('/floors')
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Floor | null>(null)
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState<Floor | null>(null)
  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (floor) =>
          (!buildingId || floor.buildingId === buildingId) &&
          (!search ||
            floor.name.toLowerCase().includes(search.toLowerCase()) ||
            floor.buildingCode?.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, buildingId, search],
  )

  const fields: FieldDef[] = [
    {
      name: 'buildingId',
      label: 'Tòa nhà',
      type: 'select',
      required: true,
      options: buildings.map((item) => ({ label: `${item.code} · ${item.name}`, value: item.id })),
    },
    { name: 'floorNumber', label: 'Số tầng', type: 'number', required: true, min: 0 },
    { name: 'name', label: 'Tên tầng', required: true, placeholder: 'Ví dụ: Tầng 12' },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      required: true,
      options: [
        { label: 'Đang hoạt động', value: 'ACTIVE' },
        { label: 'Ngừng sử dụng', value: 'INACTIVE' },
      ],
    },
  ]

  const openCreate = () => {
    setEditing(null)
    setDrawerOpen(true)
  }

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/floors/${editing.id}`, values)
        message.success('Cập nhật tầng thành công')
      } else {
        await api.post('/floors', values)
        message.success('Thêm tầng thành công')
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

  return (
    <>
      <PageHeader
        title="Quản lý tầng"
        subtitle="Tổ chức tầng theo tòa nhà và theo dõi số lượng căn hộ trên từng tầng."
        actions={
          canWrite ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Thêm tầng
            </Button>
          ) : null
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Select
            style={{ width: 220 }}
            value={buildingId ?? 'ALL'}
            onChange={(value) => setBuildingId(value === 'ALL' ? null : Number(value))}
            options={[{ label: 'Tất cả tòa nhà', value: 'ALL' }, ...buildings.map((item) => ({ label: `${item.code} · ${item.name}`, value: item.id }))]}
          />
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm tầng hoặc tòa nhà"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} tầng</span>
        </div>
        <DataTable<Floor>
          columns={[
            { title: 'Mã tòa', dataIndex: 'buildingCode', width: 90 },
            { title: 'Tòa nhà', dataIndex: 'buildingName', width: 200 },
            { title: 'Tầng', dataIndex: 'name', width: 130, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Số tầng', dataIndex: 'floorNumber', width: 90, align: 'center' },
            { title: 'Số căn hộ', dataIndex: 'apartmentCount', width: 100, align: 'center' },
            { title: 'Đang sử dụng', dataIndex: 'occupied', width: 110, align: 'center' },
            { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 100,
                    align: 'center' as const,
                    render: (_: unknown, record: Floor) => (
                      <Space size={2} onClick={(event) => event.stopPropagation()}>
                        <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setDetail(record)} />
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => {
                            setEditing(record)
                            setDrawerOpen(true)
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
          onRow={(record) => ({ onClick: () => setDetail(record) })}
        />
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật ${editing.name}` : 'Thêm tầng'}
        fields={fields}
        initialValues={
          editing
            ? { ...editing, buildingId: editing.buildingId }
            : { buildingId: buildingId ?? buildings[0]?.id, status: 'ACTIVE', floorNumber: undefined }
        }
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
      />

      <FloorDetail floor={detail} onClose={() => setDetail(null)} onOpenApartment={(id) => navigate(`/admin/apartments/${id}`)} />
    </>
  )
}

function FloorDetail({
  floor,
  onClose,
  onOpenApartment,
}: {
  floor: Floor | null
  onClose: () => void
  onOpenApartment: (id: number) => void
}) {
  const { data, loading } = useFetch<Apartment[]>(floor ? `/apartments?floorId=${floor.id}` : null)
  return (
    <Drawer open={!!floor} onClose={onClose} size={760} title={floor ? `${floor.buildingCode} · ${floor.name}` : 'Chi tiết tầng'}>
      <div className="bm-grid bm-grid-3" style={{ marginBottom: 16 }}>
        <div className="bm-note">
          <div className="bm-small bm-muted">Số căn hộ</div>
          <strong>{number(floor?.apartmentCount)}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Đang sử dụng</div>
          <strong>{number(floor?.occupied)}</strong>
        </div>
        <div className="bm-note">
          <div className="bm-small bm-muted">Trạng thái</div>
          <StatusTag status={floor?.status} />
        </div>
      </div>
      <DataTable<Apartment>
        columns={[
          { title: 'Mã căn hộ', dataIndex: 'code', width: 100 },
          { title: 'Diện tích', dataIndex: 'area', width: 100, render: (value) => `${value} m²` },
          { title: 'Loại', dataIndex: 'type', width: 130 },
          { title: 'Chủ sở hữu', dataIndex: 'ownerName', ellipsis: true },
          {
            title: 'Công nợ',
            dataIndex: 'debt',
            width: 120,
            align: 'right',
            render: (value: number) => <span className="bm-money">{compactMoney(value)}</span>,
          },
          { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
        ]}
        data={data ?? []}
        loading={loading}
        pagination={false}
        onRow={(record) => ({ onClick: () => onOpenApartment(record.id) })}
      />
    </Drawer>
  )
}
