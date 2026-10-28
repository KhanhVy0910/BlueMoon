import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  App as AntApp,
  Button,
  Drawer,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Tooltip,
  Upload,
} from 'antd'
import { DownloadOutlined, EditOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { compactMoney, exportCsv, number, parseCsv } from '../../lib/format'
import type { Apartment, Building, Floor } from '../../types'

export function ApartmentsPage() {
  const { user } = useAuth()
  const { buildings, buildingId, setBuildingId } = useUi()
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Apartment[]>('/apartments')
  const { data: floors } = useFetch<Floor[]>('/floors')
  const [search, setSearch] = useState('')
  const [floorId, setFloorId] = useState<number | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Apartment | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)

  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const floorOptions = useMemo(
    () => (floors ?? []).filter((floor) => !buildingId || floor.buildingId === buildingId),
    [floors, buildingId],
  )

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (apartment) =>
          (!buildingId || apartment.buildingId === buildingId) &&
          (!floorId || apartment.floorId === floorId) &&
          (!status || apartment.status === status) &&
          (!search ||
            apartment.code.toLowerCase().includes(search.toLowerCase()) ||
            apartment.ownerName?.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, buildingId, floorId, status, search],
  )

  const exportData = () => {
    exportCsv(
      'danh-sach-can-ho.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'code', label: 'Mã căn hộ' },
        { key: 'buildingCode', label: 'Tòa nhà' },
        { key: 'floorNumber', label: 'Tầng' },
        { key: 'area', label: 'Diện tích (m²)' },
        { key: 'type', label: 'Loại căn hộ' },
        { key: 'ownerName', label: 'Chủ sở hữu' },
        { key: 'residentCount', label: 'Số cư dân' },
        { key: 'debt', label: 'Công nợ' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  const handleImport = async (file: File) => {
    setImporting(true)
    try {
      const rows = await parseCsv(file)
      const buildingMap = new Map(buildings.map((item) => [item.code.toUpperCase(), item]))
      const floorMap = new Map((floors ?? []).map((item) => [`${item.buildingId}:${item.floorNumber}`, item]))
      const payload: Record<string, unknown>[] = []
      const errors: string[] = []
      rows.forEach((row, index) => {
        const building = buildingMap.get((row.buildingCode ?? row.building ?? '').toUpperCase())
        const floor = building ? floorMap.get(`${building.id}:${row.floorNumber ?? row.floor}`) : undefined
        if (!building || !floor) {
          errors.push(`Dòng ${index + 2}: không xác định được tòa nhà/tầng`)
          return
        }
        payload.push({
          code: row.code,
          buildingId: building.id,
          floorId: floor.id,
          area: Number(row.area),
          type: row.type || '2 phòng ngủ',
          status: (row.status || 'VACANT').toUpperCase(),
        })
      })
      if (!payload.length) {
        message.error(errors[0] ?? 'Không đọc được dữ liệu hợp lệ từ tệp CSV')
        return
      }
      const result = await api.post('/apartments/bulk', payload)
      message.success(`Đã nhập ${result.data.created} căn hộ, ${result.data.errors + errors.length} dòng lỗi`)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <>
      <PageHeader
        title="Quản lý căn hộ"
        subtitle="Theo dõi toàn bộ căn hộ, diện tích, chủ sở hữu, công nợ và tình trạng sử dụng."
        actions={
          <>
            {canWrite ? (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  style={{ display: 'none' }}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) handleImport(file)
                  }}
                />
                <Tooltip title="CSV gồm: code, buildingCode, floorNumber, area, type, status">
                  <Button icon={<UploadOutlined />} loading={importing} onClick={() => fileRef.current?.click()}>
                    Nhập CSV
                  </Button>
                </Tooltip>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setEditing(null)
                    setDrawerOpen(true)
                  }}
                >
                  Thêm căn hộ
                </Button>
              </>
            ) : null}
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất dữ liệu
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm mã căn hộ hoặc chủ sở hữu"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            style={{ width: 170 }}
            value={buildingId ?? 'ALL'}
            onChange={(value) => {
              setBuildingId(value === 'ALL' ? null : Number(value))
              setFloorId(undefined)
            }}
            options={[
              { label: 'Tất cả tòa nhà', value: 'ALL' },
              ...buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
            ]}
          />
          <Select
            allowClear
            style={{ width: 150 }}
            placeholder="Chọn tầng"
            value={floorId}
            onChange={setFloorId}
            options={floorOptions.map((item) => ({ label: item.name, value: item.id }))}
          />
          <Select
            allowClear
            style={{ width: 150 }}
            placeholder="Trạng thái"
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang sử dụng', value: 'OCCUPIED' },
              { label: 'Trống', value: 'VACANT' },
              { label: 'Đang bảo trì', value: 'MAINTENANCE' },
              { label: 'Ngừng sử dụng', value: 'INACTIVE' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} căn hộ</span>
        </div>

        <DataTable<Apartment>
          columns={[
            { title: 'Mã căn hộ', dataIndex: 'code', width: 105, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Tòa nhà', dataIndex: 'buildingCode', width: 80 },
            { title: 'Tầng', dataIndex: 'floorNumber', width: 65, align: 'center' },
            { title: 'Diện tích', dataIndex: 'area', width: 95, align: 'right', render: (value) => `${value} m²` },
            { title: 'Loại căn hộ', dataIndex: 'type', width: 130 },
            { title: 'Chủ sở hữu', dataIndex: 'ownerName', width: 170, ellipsis: true },
            { title: 'Số cư dân', dataIndex: 'residentCount', width: 90, align: 'center' },
            {
              title: 'Công nợ',
              dataIndex: 'debt',
              width: 125,
              align: 'right',
              render: (value: number) => (
                <span className="bm-money" style={{ color: value > 0 ? '#E45151' : undefined }}>
                  {compactMoney(value)}
                </span>
              ),
            },
            { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 70,
                    align: 'center' as const,
                    render: (_: unknown, record: Apartment) => (
                      <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={(event) => {
                          event.stopPropagation()
                          setEditing(record)
                          setDrawerOpen(true)
                        }}
                      />
                    ),
                  },
                ]
              : []),
          ]}
          data={filtered}
          loading={loading}
          onRow={(record) => ({ onClick: () => navigate(`/admin/apartments/${record.id}`) })}
        />
      </Panel>

      <ApartmentDrawer
        open={drawerOpen}
        editing={editing}
        buildings={buildings}
        floors={floors ?? []}
        defaultBuildingId={buildingId}
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSaved={() => {
          setDrawerOpen(false)
          setEditing(null)
          reload()
        }}
      />
    </>
  )
}

function ApartmentDrawer({
  open,
  editing,
  buildings,
  floors,
  defaultBuildingId,
  onClose,
  onSaved,
}: {
  open: boolean
  editing: Apartment | null
  buildings: Building[]
  floors: Floor[]
  defaultBuildingId: number | null
  onClose: () => void
  onSaved: () => void
}) {
  const { message } = AntApp.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState<number | null>(null)

  const currentBuilding = selectedBuilding ?? form.getFieldValue('buildingId') ?? defaultBuildingId
  const floorOptions = floors
    .filter((floor) => !currentBuilding || floor.buildingId === currentBuilding)
    .map((floor) => ({ label: `${floor.name} (${floor.apartmentCount ?? 0} căn)`, value: floor.id }))

  useEffect(() => {
    if (!open) return
    if (editing) {
      form.setFieldsValue({
        code: editing.code,
        buildingId: editing.buildingId,
        floorId: editing.floorId,
        area: editing.area,
        type: editing.type,
        status: editing.status,
      })
      setSelectedBuilding(editing.buildingId)
    } else {
      form.resetFields()
      form.setFieldsValue({ buildingId: defaultBuildingId ?? undefined, status: 'VACANT' })
      setSelectedBuilding(defaultBuildingId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, defaultBuildingId])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editing) {
        await api.put(`/apartments/${editing.id}`, values)
        message.success('Cập nhật căn hộ thành công')
      } else {
        await api.post('/apartments', values)
        message.success('Thêm căn hộ thành công')
      }
      onSaved()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editing ? `Cập nhật căn hộ ${editing.code}` : 'Thêm căn hộ'}
      size={480}
      destroyOnHidden
      forceRender
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="primary" loading={saving} onClick={submit}>
            Lưu
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" requiredMark>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          <Form.Item name="code" label="Mã căn hộ" rules={[{ required: true, message: 'Nhập mã căn hộ' }]}>
            <Input placeholder="A-1205" />
          </Form.Item>
          <Form.Item name="area" label="Diện tích (m²)" rules={[{ required: true, message: 'Nhập diện tích' }]}>
            <InputNumber style={{ width: '100%' }} min={1} />
          </Form.Item>
          <Form.Item name="buildingId" label="Tòa nhà" rules={[{ required: true, message: 'Chọn tòa nhà' }]}>
            <Select
              options={buildings.map((item) => ({ label: `${item.code} · ${item.name}`, value: item.id }))}
              onChange={(value) => {
                setSelectedBuilding(value)
                form.setFieldValue('floorId', undefined)
              }}
            />
          </Form.Item>
          <Form.Item name="floorId" label="Tầng" rules={[{ required: true, message: 'Chọn tầng' }]}>
            <Select options={floorOptions} showSearch optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="type" label="Loại căn hộ" rules={[{ required: true, message: 'Chọn loại căn hộ' }]}>
            <Select
              options={['Studio', '2 phòng ngủ', '3 phòng ngủ', 'Penthouse', 'Duplex'].map((value) => ({
                label: value,
                value,
              }))}
            />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true, message: 'Chọn trạng thái' }]}>
            <Select
              options={[
                { label: 'Đang sử dụng', value: 'OCCUPIED' },
                { label: 'Trống', value: 'VACANT' },
                { label: 'Đang bảo trì', value: 'MAINTENANCE' },
                { label: 'Ngừng sử dụng', value: 'INACTIVE' },
              ]}
            />
          </Form.Item>
        </div>
        <div className="bm-note">
          Chủ sở hữu được gán trong phân hệ Cư dân. Không thể chuyển căn hộ sang trạng thái trống khi vẫn còn cư dân cư trú.
        </div>
      </Form>
    </Drawer>
  )
}
