import { useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Select, Space } from 'antd'
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailGrid, DetailLayer, DetailTabs } from '../../components/DetailLayer'
import { LocationFilter, emptyLocation, locationQuery, type LocationValue } from '../../components/LocationFilter'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useFetch, useLookup } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { date, meterTypeLabels, number } from '../../lib/format'
import type { Apartment, Meter, MeterReading } from '../../types'

export function MetersPage() {
  const { message } = AntApp.useApp()
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Meter | null>(null)
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState<Meter | null>(null)
  const [form] = Form.useForm()
  const apartments = useLookup<Apartment>('/apartments')
  const params = locationQuery(location)
  const queryString = params.toString()
  const { data, loading, reload } = useFetch<Meter[]>(
    `/meters${queryString ? `?${queryString}` : ''}`,
    [location.buildingId, location.floorId, location.apartmentId],
  )
  const { data: readings, reload: reloadReadings } = useFetch<MeterReading[]>('/meter-readings')

  const readingsByMeter = useMemo(() => {
    const map = new Map<number, MeterReading[]>()
    for (const reading of readings ?? []) {
      const list = map.get(reading.meterId) ?? []
      list.push(reading)
      map.set(reading.meterId, list)
    }
    map.forEach((list) => list.sort((a, b) => (b.readingDate ?? '').localeCompare(a.readingDate ?? '')))
    return map
  }, [readings])

  const rows = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (data ?? []).filter((meter) => {
      if (!text) return true
      return [meter.meterCode, meter.apartmentCode].filter(Boolean).some((value) => String(value).toLowerCase().includes(text))
    })
  }, [data, query])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setOpen(true)
  }

  const openEdit = (meter: Meter) => {
    setEditing(meter)
    form.setFieldsValue({
      apartmentId: meter.apartmentId,
      meterType: meter.meterType,
      meterCode: meter.meterCode,
      initialReading: meter.initialReading,
      installedDate: meter.installedDate,
      status: meter.status,
      note: meter.note,
    })
    setOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editing) {
        await api.put(`/meters/${editing.id}`, values)
        message.success('Đã cập nhật công tơ')
      } else {
        await api.post('/meters', values)
        message.success('Đã thêm công tơ')
      }
      setOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const detailHistory = detail ? readingsByMeter.get(detail.id) ?? [] : []

  return (
    <div>
      <PageHeader
        title="Công tơ"
        subtitle="Theo dõi công tơ điện, nước và lịch sử chỉ số theo từng tháng"
        actions={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => { reload(); reloadReadings() }}>Làm mới</Button>
            {isAdmin ? <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm công tơ</Button> : null}
          </Space>
        }
      />

      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm mã công tơ, căn hộ..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 240 }}
          />
        </div>
      </div>

      <Panel noPadding>
        <DataTable<Meter>
          columns={[
            { title: 'Mã công tơ', dataIndex: 'meterCode', key: 'meterCode' },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Loại', dataIndex: 'meterType', key: 'meterType', render: (v: string) => meterTypeLabels[v] ?? v },
            {
              title: 'Chỉ số đầu',
              key: 'latestStart',
              render: (_: unknown, record: Meter) => {
                const latest = readingsByMeter.get(record.id)?.[0]
                return latest ? number(latest.startReading) : '—'
              },
            },
            {
              title: 'Chỉ số cuối',
              key: 'latestEnd',
              render: (_: unknown, record: Meter) => {
                const latest = readingsByMeter.get(record.id)?.[0]
                return latest ? number(latest.endReading) : '—'
              },
            },
            {
              title: 'Kỳ gần nhất',
              key: 'latestPeriod',
              render: (_: unknown, record: Meter) => readingsByMeter.get(record.id)?.[0]?.periodName ?? '—',
            },
            {
              title: 'Ngày ghi chỉ số',
              key: 'latestDate',
              render: (_: unknown, record: Meter) => {
                const latest = readingsByMeter.get(record.id)?.[0]
                return latest?.readingDate ? date(latest.readingDate) : '—'
              },
            },
            {
              title: 'Tiêu thụ',
              key: 'latestConsumption',
              render: (_: unknown, record: Meter) => {
                const latest = readingsByMeter.get(record.id)?.[0]
                return latest ? number(latest.consumption) : '—'
              },
            },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: '',
              key: 'actions',
              width: 90,
              render: (_: unknown, record: Meter) =>
                isAdmin ? <Button size="small" type="link" onClick={(event) => { event.stopPropagation(); openEdit(record) }}>Sửa</Button> : null,
            },
          ]}
          data={rows}
          loading={loading}
          onRow={(record) => ({
            style: { cursor: 'pointer' },
            onClick: (event) => {
              const target = event.target as HTMLElement
              if (target.closest('button, a, input, .ant-select')) return
              setDetail(record)
            },
          })}
        />
      </Panel>

      <DetailLayer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Công tơ ${detail.meterCode}` : ''}
        subtitle={detail ? `Căn hộ ${detail.apartmentCode} · ${meterTypeLabels[detail.meterType] ?? detail.meterType}` : undefined}
        status={detail ? <StatusTag status={detail.status} /> : undefined}
        width={600}
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setDetail(null)}>Đóng</Button>
            {detail && isAdmin ? (
              <Button
                type="primary"
                onClick={() => {
                  const target = detail
                  setDetail(null)
                  openEdit(target)
                }}
              >
                Sửa công tơ
              </Button>
            ) : null}
          </Space>
        }
      >
        {detail ? (
          <DetailTabs
            items={[
              {
                key: 'history',
                label: `Lịch sử chỉ số (${detailHistory.length})`,
                children: detailHistory.length ? (
                  <div className="bm-detail-list">
                    {detailHistory.map((reading) => (
                      <div className="bm-detail-line" key={reading.id}>
                        <div>
                          <strong>{reading.periodName}</strong>
                          <div>
                            <span>
                              Đầu tháng {number(reading.startReading)} → Cuối tháng {number(reading.endReading)}
                            </span>
                          </div>
                          <div>
                            <span>Tiêu thụ {number(reading.consumption)} · Ngày ghi {date(reading.readingDate)}</span>
                          </div>
                        </div>
                        <StatusTag status={reading.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bm-level-empty">Công tơ chưa có lịch sử chỉ số.</div>
                ),
              },
              {
                key: 'info',
                label: 'Thông tin công tơ',
                children: (
                  <DetailGrid
                    items={[
                      { label: 'Mã công tơ', value: detail.meterCode },
                      { label: 'Căn hộ', value: detail.apartmentCode },
                      { label: 'Loại', value: meterTypeLabels[detail.meterType] ?? detail.meterType },
                      { label: 'Chỉ số ban đầu', value: number(detail.initialReading) },
                      { label: 'Ngày lắp', value: detail.installedDate ? date(detail.installedDate) : '—' },
                      { label: 'Trạng thái', value: detail.status },
                      { label: 'Ghi chú', value: detail.note },
                    ]}
                  />
                ),
              },
            ]}
          />
        ) : null}
      </DetailLayer>

      <Modal
        open={open}
        title={editing ? 'Sửa công tơ' : 'Thêm công tơ'}
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={saving}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="apartmentId" label="Căn hộ" rules={[{ required: true, message: 'Chọn căn hộ' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={apartments.map((apartment) => ({ label: apartment.apartmentCode, value: apartment.id }))}
            />
          </Form.Item>
          <Form.Item name="meterType" label="Loại công tơ" rules={[{ required: true, message: 'Chọn loại công tơ' }]}>
            <Select options={[
              { label: 'Điện', value: 'ELECTRICITY' },
              { label: 'Nước', value: 'WATER' },
            ]} />
          </Form.Item>
          <Form.Item name="meterCode" label="Mã công tơ (để trống tự sinh)">
            <Input />
          </Form.Item>
          <Form.Item name="initialReading" label="Chỉ số ban đầu" rules={[{ required: true, message: 'Nhập chỉ số ban đầu' }]}>
            <InputNumber style={{ width: '100%' }} min={0} />
          </Form.Item>
          <Form.Item name="installedDate" label="Ngày lắp">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select options={[
              { label: 'Hoạt động', value: 'ACTIVE' },
              { label: 'Ngừng', value: 'INACTIVE' },
              { label: 'Đã thay', value: 'REPLACED' },
            ]} />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
