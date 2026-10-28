import { useMemo, useState } from 'react'
import { App as AntApp, Button, Input, Select, Space } from 'antd'
import { DownloadOutlined, EditOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, exportCsv, vehicleTypeLabels } from '../../lib/format'
import type { Apartment, Vehicle } from '../../types'

export function VehiclesPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings } = useUi()
  const { message, modal } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Vehicle[]>('/vehicles')
  const { data: apartments } = useFetch<Apartment[]>('/apartments')
  const [search, setSearch] = useState('')
  const [type, setType] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [saving, setSaving] = useState(false)
  const canWrite = user && ['ADMIN', 'MANAGER', 'SECURITY'].includes(user.role)

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!buildingId ||
            (apartments ?? []).some(
              (apartment) => apartment.id === item.apartmentId && apartment.buildingId === buildingId,
            )) &&
          (!type || item.vehicleType === type) &&
          (!status || item.status === status) &&
          (!search ||
            item.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
            item.ownerName?.toLowerCase().includes(search.toLowerCase()) ||
            item.apartmentCode?.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, buildingId, apartments, type, status, search],
  )

  const fields: FieldDef[] = [
    { name: 'plateNumber', label: 'Biển số xe', required: true, placeholder: '29B-12345' },
    {
      name: 'vehicleType',
      label: 'Loại phương tiện',
      type: 'select',
      required: true,
      options: Object.entries(vehicleTypeLabels).map(([value, label]) => ({ value, label })),
    },
    {
      name: 'apartmentId',
      label: 'Căn hộ',
      type: 'select',
      required: true,
      fullWidth: true,
      options: (apartments ?? []).map((item) => ({ label: `${item.code} · ${item.buildingCode}`, value: item.id })),
    },
    { name: 'ownerName', label: 'Chủ phương tiện', required: true },
    { name: 'cardCode', label: 'Mã thẻ gửi xe', placeholder: 'CARD-0001' },
    { name: 'slot', label: 'Chỗ đỗ', placeholder: 'B1-M012' },
    { name: 'registeredAt', label: 'Ngày đăng ký', type: 'date', required: true },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      required: true,
      options: [
        { label: 'Đang hoạt động', value: 'ACTIVE' },
        { label: 'Ngừng hoạt động', value: 'INACTIVE' },
      ],
    },
  ]

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/vehicles/${editing.id}`, values)
        message.success('Cập nhật phương tiện thành công')
      } else {
        await api.post('/vehicles', values)
        message.success('Đăng ký phương tiện thành công')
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

  const endRegistration = (record: Vehicle) => {
    modal.confirm({
      title: 'Kết thúc đăng ký phương tiện?',
      content: `Phương tiện ${record.plateNumber} sẽ ngừng tính phí gửi xe từ kỳ tiếp theo. Lịch sử vẫn được giữ lại.`,
      okText: 'Kết thúc',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await api.patch(`/vehicles/${record.id}/end`)
          message.success('Đã kết thúc đăng ký phương tiện')
          reload()
        } catch (error) {
          message.error(errorMessage(error))
        }
      },
    })
  }

  const exportData = () => {
    exportCsv(
      'danh-sach-phuong-tien.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'plateNumber', label: 'Biển số' },
        { key: 'vehicleType', label: 'Loại xe', format: (value) => vehicleTypeLabels[String(value)] ?? String(value ?? '') },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'buildingCode', label: 'Tòa nhà' },
        { key: 'ownerName', label: 'Chủ phương tiện' },
        { key: 'cardCode', label: 'Mã thẻ' },
        { key: 'slot', label: 'Chỗ đỗ' },
        { key: 'registeredAt', label: 'Ngày đăng ký' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Phương tiện"
        subtitle="Quản lý đăng ký xe, thẻ gửi xe và chỗ đỗ của cư dân."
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
                Đăng ký phương tiện
              </Button>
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
            placeholder="Tìm biển số, chủ xe hoặc căn hộ"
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
            placeholder="Loại xe"
            style={{ width: 140 }}
            value={type}
            onChange={setType}
            options={Object.entries(vehicleTypeLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 145 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang hoạt động', value: 'ACTIVE' },
              { label: 'Ngừng hoạt động', value: 'INACTIVE' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} phương tiện</span>
        </div>

        <DataTable<Vehicle>
          columns={[
            { title: 'Biển số', dataIndex: 'plateNumber', width: 120, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Loại xe', dataIndex: 'vehicleType', width: 110, render: (value) => vehicleTypeLabels[value] ?? value },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 90 },
            { title: 'Tòa', dataIndex: 'buildingCode', width: 70 },
            { title: 'Chủ phương tiện', dataIndex: 'ownerName', width: 170 },
            { title: 'Mã thẻ', dataIndex: 'cardCode', width: 110 },
            { title: 'Chỗ đỗ', dataIndex: 'slot', width: 100 },
            { title: 'Ngày đăng ký', dataIndex: 'registeredAt', width: 125, render: (value) => date(value) },
            { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 100,
                    align: 'center' as const,
                    render: (_: unknown, record: Vehicle) => (
                      <Space size={2}>
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => {
                            setEditing(record)
                            setDrawerOpen(true)
                          }}
                        />
                        {record.status === 'ACTIVE' ? (
                          <Button type="text" size="small" danger icon={<StopOutlined />} onClick={() => endRegistration(record)} />
                        ) : null}
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
          data={filtered}
          loading={loading}
          emptyText="Chưa có phương tiện đăng ký"
        />
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật xe ${editing.plateNumber}` : 'Đăng ký phương tiện'}
        fields={fields}
        initialValues={
          editing
            ? { ...editing, registeredAt: editing.registeredAt }
            : { status: 'ACTIVE', vehicleType: 'MOTORBIKE', registeredAt: new Date().toISOString().slice(0, 10) }
        }
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
        width={520}
      />
    </>
  )
}
