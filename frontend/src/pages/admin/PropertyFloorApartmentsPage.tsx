import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Segmented, Select, Space } from 'antd'
import { ArrowLeftOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { HierarchyBar } from '../../components/HierarchyBar'
import { Panel } from '../../components/Panel'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import type { Apartment, Building, Floor } from '../../types'

const statusOptions = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Đang sử dụng', value: 'OCCUPIED' },
  { label: 'Trống', value: 'VACANT' },
  { label: 'Bảo trì', value: 'MAINTENANCE' },
]

export function PropertyFloorApartmentsPage() {
  const navigate = useNavigate()
  const { buildingId, floorId } = useParams()
  const buildingKey = Number(buildingId)
  const floorKey = Number(floorId)
  const { message } = AntApp.useApp()
  const { data: buildings } = useFetch<Building[]>('/buildings')
  const { data: floors } = useFetch<Floor[]>(`/floors?buildingId=${buildingKey}`, [buildingKey])
  const { data: apartments, loading, reload } = useFetch<Apartment[]>(`/apartments?floorId=${floorKey}`, [floorKey])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const building = useMemo(() => (buildings ?? []).find((item) => item.id === buildingKey), [buildingKey, buildings])
  const floor = useMemo(() => (floors ?? []).find((item) => item.id === floorKey), [floorKey, floors])

  const counts = useMemo(() => {
    const result: Record<string, number> = { ALL: apartments?.length ?? 0 }
    for (const apartment of apartments ?? []) {
      result[apartment.status] = (result[apartment.status] ?? 0) + 1
    }
    return result
  }, [apartments])

  const filtered = useMemo(
    () => (apartments ?? []).filter((item) => statusFilter === 'ALL' || item.status === statusFilter),
    [apartments, statusFilter],
  )

  const openCreate = () => {
    form.resetFields()
    form.setFieldsValue({ apartmentType: 'STUDIO', status: 'VACANT' })
    setModalOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/apartments', {
        apartmentCode: values.apartmentCode,
        floorId: floorKey,
        area: values.area,
        apartmentType: values.apartmentType,
        status: values.status,
        note: values.note,
      })
      message.success('Đã thêm căn hộ')
      setModalOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const title = floor
    ? `Tầng ${floor.floorNumber}${building ? ` · Tòa ${building.code}` : ''}`
    : 'Danh sách căn hộ'

  return (
    <div>
      <HierarchyBar
        items={[
          { label: 'Mặt bằng', to: '/admin/buildings' },
          { label: building ? `Tòa ${building.code}` : 'Tòa nhà', to: `/admin/buildings/${buildingKey}` },
          { label: floor ? `Tầng ${floor.floorNumber}` : 'Tầng' },
        ]}
      />
      <PageHeader
        title={title}
        subtitle="Chọn căn hộ để xem cư dân và thông tin chi tiết"
        actions={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/admin/buildings/${buildingKey}`)}>
              Danh sách tầng
            </Button>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm căn hộ</Button>
          </Space>
        }
      />

      <div className="bm-toolbar">
        <Segmented
          value={statusFilter}
          onChange={(value) => setStatusFilter(String(value))}
          options={statusOptions.map((item) => ({ label: `${item.label} (${counts[item.value] ?? 0})`, value: item.value }))}
        />
      </div>

      <Panel>
        <div className="bm-level-grid is-compact">
          {filtered.map((apartment) => (
            <div
              key={apartment.id}
              className="bm-level-card"
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/admin/apartments/${apartment.id}`)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  navigate(`/admin/apartments/${apartment.id}`)
                }
              }}
            >
              <div className="bm-level-card-head">
                <div>
                  <div className="bm-level-card-title">{apartment.apartmentCode}</div>
                  <div className="bm-level-card-sub">{apartment.apartmentType} · {apartment.area} m²</div>
                </div>
                <StatusTag status={apartment.status} />
              </div>
              <div className="bm-level-card-stats">
                <div className="bm-level-card-stat">
                  <span>Cư dân</span>
                  <strong>{apartment.residentCount ?? 0}</strong>
                </div>
                <div className="bm-level-card-stat">
                  <span>Chủ hộ</span>
                  <strong style={{ fontSize: 12 }}>{apartment.headName || '—'}</strong>
                </div>
              </div>
              <div className="bm-level-card-foot">
                <span>{apartment.householdCode ? `Hộ ${apartment.householdCode}` : 'Chưa có hộ'}</span>
              </div>
            </div>
          ))}
          {!loading && !filtered.length ? (
            <div className="bm-level-empty">
              {apartments?.length ? 'Không có căn hộ ở trạng thái này.' : 'Tầng này chưa có căn hộ. Hãy thêm căn hộ mới.'}
            </div>
          ) : null}
        </div>
      </Panel>

      <Modal
        open={modalOpen}
        title="Thêm căn hộ"
        onCancel={() => setModalOpen(false)}
        onOk={submit}
        confirmLoading={saving}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="apartmentCode" label="Mã căn hộ" rules={[{ required: true, message: 'Nhập mã căn hộ' }]}>
            <Input placeholder={`Ví dụ: ${building?.code ?? 'A'}-${floor?.floorNumber ?? 1}01`} />
          </Form.Item>
          <Form.Item name="area" label="Diện tích (m²)" rules={[{ required: true, message: 'Nhập diện tích' }]}>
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
    </div>
  )
}
