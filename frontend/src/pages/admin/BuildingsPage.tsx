import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntApp, Button, Drawer, Input, Progress, Select, Space, Tabs, Tag } from 'antd'
import { EditOutlined, EyeOutlined, PlusOutlined, PoweroffOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { compactMoney, date, money, number } from '../../lib/format'
import type { Apartment, Building, Facility, Floor, Invoice, Resident } from '../../types'

const fields: FieldDef[] = [
  { name: 'code', label: 'Mã tòa nhà', required: true, placeholder: 'Ví dụ: A' },
  { name: 'name', label: 'Tên tòa nhà', required: true, placeholder: 'Blue Moon Alpha' },
  { name: 'address', label: 'Địa chỉ', fullWidth: true, placeholder: 'Số nhà, đường, quận, thành phố' },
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

export function BuildingsPage() {
  const { user } = useAuth()
  const { refreshLookups } = useUi()
  const navigate = useNavigate()
  const { message, modal } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Building[]>('/buildings')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Building | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER'
  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!status || item.status === status) &&
          (!search ||
            item.code.toLowerCase().includes(search.toLowerCase()) ||
            item.name.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, search, status],
  )

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/buildings/${editing.id}`, values)
        message.success('Cập nhật tòa nhà thành công')
      } else {
        await api.post('/buildings', values)
        message.success('Thêm tòa nhà thành công')
      }
      setDrawerOpen(false)
      setEditing(null)
      reload()
      refreshLookups()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = (building: Building) => {
    const next = building.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    modal.confirm({
      title: next === 'INACTIVE' ? 'Ngừng sử dụng tòa nhà?' : 'Kích hoạt lại tòa nhà?',
      content:
        next === 'INACTIVE'
          ? 'Tòa nhà sẽ không còn hiển thị trong các lựa chọn vận hành mới. Dữ liệu lịch sử vẫn được giữ nguyên.'
          : 'Tòa nhà sẽ được đưa trở lại trạng thái hoạt động.',
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await api.patch(`/buildings/${building.id}/status`, { status: next })
          message.success('Cập nhật trạng thái thành công')
          reload()
          refreshLookups()
        } catch (error) {
          message.error(errorMessage(error))
        }
      },
    })
  }

  return (
    <>
      <PageHeader
        title="Quản lý tòa nhà"
        subtitle="Quản lý cấu trúc tòa nhà, số tầng và tình trạng sử dụng căn hộ trong toàn khu."
        actions={
          canWrite ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditing(null)
                setDrawerOpen(true)
              }}
            >
              Thêm tòa nhà
            </Button>
          ) : null
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm theo mã hoặc tên tòa nhà"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 160 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang hoạt động', value: 'ACTIVE' },
              { label: 'Ngừng sử dụng', value: 'INACTIVE' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} tòa nhà</span>
        </div>

        <DataTable<Building>
          columns={[
            { title: 'Mã tòa', dataIndex: 'code', width: 80, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Tên tòa nhà', dataIndex: 'name', width: 200 },
            { title: 'Địa chỉ', dataIndex: 'address', ellipsis: true, width: 260 },
            { title: 'Số tầng', dataIndex: 'floors', width: 80, align: 'center' },
            { title: 'Tổng căn hộ', dataIndex: 'apartmentCount', width: 100, align: 'center' },
            { title: 'Đang sử dụng', dataIndex: 'occupied', width: 110, align: 'center' },
            {
              title: 'Công nợ',
              dataIndex: 'debt',
              width: 125,
              align: 'right',
              render: (value: number) => <span className="bm-money">{compactMoney(value)}</span>,
            },
            {
              title: 'Trạng thái',
              dataIndex: 'status',
              width: 135,
              render: (value: string) => <StatusTag status={value} />,
            },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 130,
                    align: 'center' as const,
                    render: (_: unknown, record: Building) => (
                      <Space size={2} onClick={(event) => event.stopPropagation()}>
                        <Button
                          type="text"
                          size="small"
                          icon={<EyeOutlined />}
                          onClick={() => setDetailId(record.id)}
                        />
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
                          danger={record.status === 'ACTIVE'}
                          icon={<PoweroffOutlined />}
                          onClick={() => toggleStatus(record)}
                        />
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
          data={filtered}
          loading={loading}
          onRow={(record) => ({ onClick: () => setDetailId(record.id) })}
          emptyText="Chưa có tòa nhà nào"
        />
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật tòa nhà ${editing.name}` : 'Thêm tòa nhà'}
        fields={fields}
        initialValues={editing ? { ...editing, status: editing.status } : { status: 'ACTIVE' }}
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
      />

      <BuildingDetailDrawer id={detailId} onClose={() => setDetailId(null)} onOpenApartment={(apartmentId) => navigate(`/admin/apartments/${apartmentId}`)} />
    </>
  )
}

function BuildingDetailDrawer({
  id,
  onClose,
  onOpenApartment,
}: {
  id: number | null
  onClose: () => void
  onOpenApartment: (id: number) => void
}) {
  const { data, loading } = useFetch<Building & {
    floorList?: Floor[]
    apartmentList?: Apartment[]
    facilityList?: Facility[]
    finance?: { invoiced: number; paid: number; debt: number; invoiceCount: number; overdueCount: number }
    invoiceList?: Invoice[]
  }>(id ? `/buildings/${id}` : null)
  const { data: residents } = useFetch<Resident[]>(id ? `/residents?buildingId=${id}` : null)

  return (
    <Drawer open={!!id} onClose={onClose} size={860} title={data ? `Tòa nhà ${data.name}` : 'Chi tiết tòa nhà'}>
      <Tabs
        items={[
          {
            key: 'overview',
            label: 'Tổng quan',
            children: data ? (
              <div className="bm-stack">
                <div className="bm-detail-hero">
                  <div className="bm-inline">
                    <div className="bm-detail-icon">{data.code}</div>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 700 }}>{data.name}</div>
                      <div className="bm-small bm-muted">{data.address}</div>
                    </div>
                  </div>
                  <StatusTag status={data.status} />
                </div>
                <div className="bm-meta-grid" style={{ padding: 0 }}>
                  <div className="bm-meta-item">
                    <span>Số tầng</span>
                    <strong>{number(data.floors)}</strong>
                  </div>
                  <div className="bm-meta-item">
                    <span>Tổng căn hộ</span>
                    <strong>{number(data.apartmentCount)}</strong>
                  </div>
                  <div className="bm-meta-item">
                    <span>Đang sử dụng</span>
                    <strong>{number(data.occupied)}</strong>
                  </div>
                  <div className="bm-meta-item">
                    <span>Công nợ</span>
                    <strong>{money(data.debt)}</strong>
                  </div>
                </div>
                <div>
                  <div className="bm-inline" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                    <span className="bm-small bm-muted">Tỷ lệ lấp đầy</span>
                    <strong style={{ fontSize: 12 }}>{Math.round(((data.occupied ?? 0) / (data.apartmentCount || 1)) * 100)}%</strong>
                  </div>
                  <Progress
                    percent={Math.round(((data.occupied ?? 0) / (data.apartmentCount || 1)) * 100)}
                    strokeColor="#F46B35"
                    railColor="#F0F2F5"
                    showInfo={false}
                  />
                </div>
                <div className="bm-note">
                  Tòa nhà có {number(data.vacant)} căn trống và {number(data.maintenance)} căn đang bảo trì. Dữ liệu được tổng
                  hợp trực tiếp từ hệ thống quản lý căn hộ.
                </div>
              </div>
            ) : null,
          },
          {
            key: 'floors',
            label: `Tầng (${data?.floorList?.length ?? 0})`,
            children: (
              <DataTable<Floor>
                columns={[
                  { title: 'Tầng', dataIndex: 'name', width: 120 },
                  { title: 'Số căn hộ', dataIndex: 'apartmentCount', width: 110, align: 'center' },
                  { title: 'Đang sử dụng', dataIndex: 'occupied', width: 110, align: 'center' },
                  { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
                ]}
                data={data?.floorList ?? []}
                loading={loading}
                pagination={false}
              />
            ),
          },
          {
            key: 'apartments',
            label: `Căn hộ (${data?.apartmentList?.length ?? 0})`,
            children: (
              <DataTable<Apartment>
                columns={[
                  { title: 'Mã căn hộ', dataIndex: 'code', width: 100 },
                  { title: 'Tầng', dataIndex: 'floorNumber', width: 70, align: 'center' },
                  { title: 'Diện tích', dataIndex: 'area', width: 100, align: 'right', render: (value) => `${value} m²` },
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
                data={data?.apartmentList ?? []}
                loading={loading}
                onRow={(record) => ({ onClick: () => onOpenApartment(record.id) })}
              />
            ),
          },
          {
            key: 'residents',
            label: `Cư dân (${residents?.length ?? 0})`,
            children: (
              <DataTable<Resident>
                columns={[
                  { title: 'Mã', dataIndex: 'code', width: 90 },
                  { title: 'Họ tên', dataIndex: 'fullName', width: 180 },
                  { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 90 },
                  { title: 'Quan hệ', dataIndex: 'relationship', width: 120, render: (value) => value || '—' },
                  { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
                  { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (value) => <StatusTag status={value} /> },
                ]}
                data={residents ?? []}
                loading={loading}
              />
            ),
          },
          {
            key: 'finance',
            label: 'Tài chính',
            children: (
              <div className="bm-stack">
                <div className="bm-grid bm-grid-4">
                  <div className="bm-note">
                    <div className="bm-small bm-muted">Tổng hóa đơn</div>
                    <strong style={{ fontSize: 18 }}>{compactMoney(data?.finance?.invoiced)}</strong>
                  </div>
                  <div className="bm-note">
                    <div className="bm-small bm-muted">Đã thu</div>
                    <strong style={{ fontSize: 18, color: '#18A66A' }}>{compactMoney(data?.finance?.paid)}</strong>
                  </div>
                  <div className="bm-note">
                    <div className="bm-small bm-muted">Còn nợ</div>
                    <strong style={{ fontSize: 18, color: '#E45151' }}>{compactMoney(data?.finance?.debt)}</strong>
                  </div>
                  <div className="bm-note">
                    <div className="bm-small bm-muted">Hóa đơn quá hạn</div>
                    <strong style={{ fontSize: 18 }}>{number(data?.finance?.overdueCount)}</strong>
                  </div>
                </div>
                <DataTable<Invoice>
                  columns={[
                    { title: 'Mã hóa đơn', dataIndex: 'code', width: 180 },
                    { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 90 },
                    { title: 'Kỳ', dataIndex: 'periodName', width: 120 },
                    { title: 'Hạn thanh toán', dataIndex: 'dueDate', width: 130, render: (value) => date(value) },
                    { title: 'Tổng tiền', dataIndex: 'totalAmount', width: 130, align: 'right', render: (value) => money(value) },
                    { title: 'Đã trả', dataIndex: 'paidAmount', width: 130, align: 'right', render: (value) => money(value) },
                    {
                      title: 'Còn nợ',
                      dataIndex: 'debt',
                      width: 130,
                      align: 'right',
                      render: (value: number) => <span style={{ color: value > 0 ? '#E45151' : undefined }}>{money(value)}</span>,
                    },
                    { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
                  ]}
                  data={data?.invoiceList ?? []}
                  loading={loading}
                  emptyText="Tòa nhà chưa có hóa đơn"
                />
              </div>
            ),
          },
          {
            key: 'facilities',
            label: `Tài sản (${data?.facilityList?.length ?? 0})`,
            children: (
              <DataTable<Facility>
                columns={[
                  { title: 'Mã', dataIndex: 'code', width: 110 },
                  { title: 'Tên thiết bị', dataIndex: 'name', width: 200 },
                  { title: 'Vị trí', dataIndex: 'location', width: 170 },
                  { title: 'Bảo trì tiếp theo', dataIndex: 'nextMaintenanceAt', width: 140, render: (value) => date(value) },
                  { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
                ]}
                data={data?.facilityList ?? []}
                loading={loading}
              />
            ),
          },
        ]}
      />
    </Drawer>
  )
}
