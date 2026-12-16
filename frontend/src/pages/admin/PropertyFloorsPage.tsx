import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Space } from 'antd'
import { ApartmentOutlined, ArrowLeftOutlined, HomeOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { HierarchyBar } from '../../components/HierarchyBar'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import type { Building, Floor } from '../../types'

export function PropertyFloorsPage() {
  const navigate = useNavigate()
  const { buildingId } = useParams()
  const buildingKey = Number(buildingId)
  const { message } = AntApp.useApp()
  const { data: buildings, loading: buildingLoading } = useFetch<Building[]>('/buildings')
  const { data: floors, loading: floorLoading, reload } = useFetch<Floor[]>(`/floors?buildingId=${buildingKey}`, [buildingKey])
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const building = useMemo(
    () => (buildings ?? []).find((item) => item.id === buildingKey),
    [buildingKey, buildings],
  )

  const list = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (floors ?? []).filter((floor) => !text || `tầng ${floor.floorNumber}`.includes(text) || String(floor.floorNumber) === text)
  }, [floors, query])

  const totals = useMemo(() => {
    const items = floors ?? []
    const apartments = items.reduce((sum, item) => sum + (item.apartmentCount ?? 0), 0)
    const occupied = items.reduce((sum, item) => sum + (item.occupied ?? 0), 0)
    return { floors: items.length, apartments, occupied, vacant: apartments - occupied }
  }, [floors])

  const openCreate = () => {
    form.resetFields()
    setModalOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/floors', { buildingId: buildingKey, floorNumber: values.floorNumber })
      message.success('Đã thêm tầng')
      setModalOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <HierarchyBar
        items={[
          { label: 'Mặt bằng', to: '/admin/buildings' },
          { label: building ? `Tòa ${building.code}${building.name ? ` · ${building.name}` : ''}` : 'Tòa nhà' },
        ]}
      />
      <PageHeader
        title={building ? `Tòa ${building.code} · ${building.name}` : 'Tòa nhà'}
        subtitle="Chọn tầng để xem danh sách căn hộ"
        actions={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/admin/buildings')}>Danh sách tòa</Button>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm tầng</Button>
          </Space>
        }
      />

      <div className="bm-finance-kpis">
        <KpiCard label="Tầng" value={totals.floors} sub="Trong tòa nhà" icon={<ApartmentOutlined />} tone="blue" loading={floorLoading} />
        <KpiCard label="Tổng căn hộ" value={totals.apartments} sub="Trên tất cả tầng" icon={<HomeOutlined />} tone="teal" loading={floorLoading} />
        <KpiCard label="Đang sử dụng" value={totals.occupied} sub="Căn có người ở" icon={<HomeOutlined />} tone="green" loading={floorLoading} />
        <KpiCard label="Còn trống" value={totals.vacant} sub="Sẵn sàng khai thác" icon={<HomeOutlined />} tone="orange" loading={floorLoading} />
      </div>

      <div className="bm-toolbar">
        <div className="bm-toolbar-right" />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm tầng..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 220 }}
          />
        </div>
      </div>

      <Panel>
        <div className="bm-level-grid">
          {list.map((floor) => {
            const total = floor.apartmentCount ?? 0
            const occupied = floor.occupied ?? 0
            const vacant = total - occupied
            const rate = total ? Math.round((occupied / total) * 100) : 0
            return (
              <div
                key={floor.id}
                className="bm-level-card"
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/admin/buildings/${buildingKey}/floors/${floor.id}`)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate(`/admin/buildings/${buildingKey}/floors/${floor.id}`)
                  }
                }}
              >
                <div className="bm-level-card-head">
                  <div>
                    <div className="bm-level-card-title">Tầng {floor.floorNumber}</div>
                    <div className="bm-level-card-sub">Tòa {floor.buildingCode} · Lấp đầy {rate}%</div>
                  </div>
                  <StatusTag status={floor.status} />
                </div>
                <div className="bm-level-card-stats">
                  <div className="bm-level-card-stat">
                    <span>Căn hộ</span>
                    <strong>{total}</strong>
                  </div>
                  <div className="bm-level-card-stat">
                    <span>Đang ở</span>
                    <strong className="is-lime">{occupied}</strong>
                  </div>
                  <div className="bm-level-card-stat">
                    <span>Trống</span>
                    <strong>{vacant}</strong>
                  </div>
                </div>
                <div className="bm-level-card-foot">
                  <span>{vacant > 0 ? `${vacant} căn chưa sử dụng` : 'Đã lấp đầy'}</span>
                </div>
              </div>
            )
          })}
          {!floorLoading && !buildingLoading && !list.length ? (
            <div className="bm-level-empty">
              {building ? 'Tòa nhà chưa có tầng nào. Hãy thêm tầng để bắt đầu.' : 'Không tìm thấy tòa nhà.'}
            </div>
          ) : null}
        </div>
      </Panel>

      <Modal
        open={modalOpen}
        title="Thêm tầng"
        onCancel={() => setModalOpen(false)}
        onOk={submit}
        confirmLoading={saving}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="floorNumber" label="Số tầng" rules={[{ required: true, message: 'Nhập số tầng' }]}>
            <InputNumber style={{ width: '100%' }} min={1} placeholder="Ví dụ: 1" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
