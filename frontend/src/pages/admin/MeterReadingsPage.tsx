import { useEffect, useMemo, useRef, useState } from 'react'
import {
  App as AntApp,
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Tooltip,
} from 'antd'
import { CheckCircleOutlined, DownloadOutlined, EditOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, exportCsv, number, parseCsv } from '../../lib/format'
import type { Apartment, MeterReading } from '../../types'

export function MeterReadingsPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings, periods, periodId, setPeriodId } = useUi()
  const { message } = AntApp.useApp()
  const [type, setType] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<MeterReading | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const { data: apartments } = useFetch<Apartment[]>('/apartments')

  const query = new URLSearchParams()
  if (periodId) query.set('periodId', String(periodId))
  if (buildingId) query.set('buildingId', String(buildingId))
  if (type) query.set('meterType', type)
  if (status) query.set('status', status)
  if (search) query.set('search', search)
  const { data, loading, reload } = useFetch<MeterReading[]>(`/meter-readings?${query.toString()}`, [
    periodId,
    buildingId,
    type,
    status,
    search,
  ])

  const canWrite = user && ['ADMIN', 'ACCOUNTANT', 'TECHNICIAN'].includes(user.role)

  const apartmentOptions = useMemo(
    () =>
      (apartments ?? [])
        .filter((item) => !buildingId || item.buildingId === buildingId)
        .map((item) => ({ label: `${item.code} · ${item.buildingCode} · Tầng ${item.floorNumber}`, value: item.id })),
    [apartments, buildingId],
  )

  const exportData = () => {
    exportCsv(
      'chi-so-dien-nuoc.csv',
      (data ?? []).map((item) => ({ ...item })),
      [
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'buildingCode', label: 'Tòa nhà' },
        { key: 'periodName', label: 'Kỳ ghi nhận' },
        { key: 'meterType', label: 'Loại công tơ', format: (value) => (value === 'ELECTRIC' ? 'Điện' : 'Nước') },
        { key: 'previousValue', label: 'Chỉ số đầu kỳ' },
        { key: 'currentValue', label: 'Chỉ số cuối kỳ' },
        { key: 'consumption', label: 'Tiêu thụ' },
        { key: 'recordedAt', label: 'Ngày ghi nhận' },
        { key: 'recordedBy', label: 'Người ghi nhận' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  const verify = async (record: MeterReading) => {
    try {
      await api.patch(`/meter-readings/${record.id}/verify`)
      message.success('Đã xác minh chỉ số')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const importData = async (file: File) => {
    setImporting(true)
    try {
      const rows = await parseCsv(file)
      const apartmentMap = new Map((apartments ?? []).map((item) => [item.code.toUpperCase(), item]))
      const periodMap = new Map(periods.map((item) => [item.code, item]))
      const payload: Record<string, unknown>[] = []
      let errors = 0
      rows.forEach((row) => {
        const apartment = apartmentMap.get((row.apartmentCode ?? '').toUpperCase())
        const period = periodMap.get(row.periodCode ?? '')
        if (!apartment || !period) {
          errors++
          return
        }
        payload.push({
          apartmentId: apartment.id,
          periodId: period.id,
          meterType: (row.meterType || 'ELECTRIC').toUpperCase(),
          previousValue: Number(row.previousValue),
          currentValue: Number(row.currentValue),
          recordedBy: user?.fullName || 'Ban quản lý',
          recordedAt: dayjs().format('YYYY-MM-DDTHH:mm:ss'),
        })
      })
      if (!payload.length) {
        message.error('Tệp CSV không có dòng hợp lệ. Cần các cột apartmentCode, periodCode, meterType, previousValue, currentValue.')
        return
      }
      const result = await api.post('/meter-readings/bulk', payload)
      message.success(`Đã nhập ${result.data.success} chỉ số, ${result.data.failed + errors} dòng lỗi`)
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
        title="Chỉ số điện nước"
        subtitle="Ghi nhận chỉ số đầu kỳ, cuối kỳ và kiểm tra mức tiêu thụ bất thường."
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
                    if (file) importData(file)
                  }}
                />
                <Tooltip title="CSV: apartmentCode, periodCode, meterType, previousValue, currentValue">
                  <Button icon={<UploadOutlined />} loading={importing} onClick={() => fileRef.current?.click()}>
                    Nhập Excel/CSV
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
                  Nhập chỉ số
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
          <Select
            style={{ width: 150 }}
            value={periodId ?? undefined}
            onChange={(value) => setPeriodId(Number(value))}
            placeholder="Kỳ ghi nhận"
            options={periods.map((item) => ({ label: item.name, value: item.id }))}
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
            style={{ width: 130 }}
            placeholder="Loại công tơ"
            value={type}
            onChange={setType}
            options={[
              { label: 'Điện', value: 'ELECTRIC' },
              { label: 'Nước', value: 'WATER' },
            ]}
          />
          <Select
            allowClear
            style={{ width: 150 }}
            placeholder="Trạng thái"
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đã xác minh', value: 'VERIFIED' },
              { label: 'Cần kiểm tra', value: 'WARNING' },
            ]}
          />
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm mã căn hộ"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{data?.length ?? 0} bản ghi</span>
        </div>

        <DataTable<MeterReading>
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 100 },
            { title: 'Tòa', dataIndex: 'buildingCode', width: 70 },
            { title: 'Kỳ', dataIndex: 'periodName', width: 120 },
            {
              title: 'Công tơ',
              dataIndex: 'meterType',
              width: 100,
              render: (value) => (value === 'ELECTRIC' ? 'Điện' : 'Nước'),
            },
            { title: 'Đầu kỳ', dataIndex: 'previousValue', width: 100, align: 'right', render: (value) => number(value) },
            { title: 'Cuối kỳ', dataIndex: 'currentValue', width: 100, align: 'right', render: (value) => number(value) },
            {
              title: 'Tiêu thụ',
              dataIndex: 'consumption',
              width: 100,
              align: 'right',
              render: (value: number) => <strong>{number(value)}</strong>,
            },
            { title: 'Ngày ghi', dataIndex: 'recordedAt', width: 150, render: (value) => dateTime(value) },
            { title: 'Người ghi', dataIndex: 'recordedBy', width: 140 },
            { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 100,
                    align: 'center' as const,
                    render: (_: unknown, record: MeterReading) => (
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
                        {record.status === 'WARNING' ? (
                          <Tooltip title="Xác minh chỉ số">
                            <Button type="text" size="small" icon={<CheckCircleOutlined />} onClick={() => verify(record)} />
                          </Tooltip>
                        ) : null}
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
          data={data ?? []}
          loading={loading}
          emptyText="Chưa có dữ liệu chỉ số"
        />
        <div className="bm-note warning" style={{ marginTop: 12 }}>
          Hệ thống cảnh báo khi chỉ số cuối kỳ nhỏ hơn đầu kỳ hoặc mức tiêu thụ vượt ngưỡng cấu hình. Điều chỉnh giảm
          chỉ số bắt buộc phải nhập lý do và được lưu vào nhật ký.
        </div>
      </Panel>

      <MeterDrawer
        open={drawerOpen}
        editing={editing}
        apartments={apartmentOptions}
        periods={periods}
        defaultPeriodId={periodId}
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

function MeterDrawer({
  open,
  editing,
  apartments,
  periods,
  defaultPeriodId,
  defaultBuildingId,
  onClose,
  onSaved,
}: {
  open: boolean
  editing: MeterReading | null
  apartments: { label: string; value: number }[]
  periods: { id: number; name: string }[]
  defaultPeriodId: number | null
  defaultBuildingId: number | null
  onClose: () => void
  onSaved: () => void
}) {
  const { user } = useAuth()
  const { message } = AntApp.useApp()
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const apartmentId = Form.useWatch('apartmentId', form)
  const meterType = Form.useWatch('meterType', form)

  useEffect(() => {
    if (!open) return
    if (editing) {
      form.setFieldsValue({
        ...editing,
        recordedAt: editing.recordedAt ? dayjs(editing.recordedAt) : dayjs(),
        adjustmentReason: '',
      })
    } else {
      form.resetFields()
      form.setFieldsValue({
        periodId: defaultPeriodId ?? periods[0]?.id,
        meterType: 'ELECTRIC',
        recordedBy: user?.fullName ?? 'Ban quản lý',
        recordedAt: dayjs(),
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, defaultPeriodId])

  useEffect(() => {
    if (!open || editing || !apartmentId || !meterType) return
    api
      .get('/meter-readings/previous', { params: { apartmentId, meterType } })
      .then((response) => {
        if (response.data?.currentValue != null) {
          form.setFieldValue('previousValue', Number(response.data.currentValue))
        }
      })
      .catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apartmentId, meterType, open])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const payload = {
        ...values,
        recordedAt: values.recordedAt ? values.recordedAt.format('YYYY-MM-DDTHH:mm:ss') : null,
      }
      if (editing) {
        await api.put(`/meter-readings/${editing.id}`, payload)
        message.success('Cập nhật chỉ số thành công')
      } else {
        await api.post('/meter-readings', payload)
        message.success('Ghi chỉ số thành công')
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
      size={500}
      title={editing ? `Cập nhật chỉ số ${editing.apartmentCode}` : 'Ghi chỉ số điện nước'}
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
        <Form.Item name="apartmentId" label="Căn hộ" rules={[{ required: true, message: 'Chọn căn hộ' }]}>
          <Select options={apartments} showSearch optionFilterProp="label" />
        </Form.Item>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          <Form.Item name="periodId" label="Kỳ ghi nhận" rules={[{ required: true, message: 'Chọn kỳ ghi nhận' }]}>
            <Select options={periods.map((item) => ({ label: item.name, value: item.id }))} />
          </Form.Item>
          <Form.Item name="meterType" label="Loại công tơ" rules={[{ required: true, message: 'Chọn loại công tơ' }]}>
            <Select
              options={[
                { label: 'Điện', value: 'ELECTRIC' },
                { label: 'Nước', value: 'WATER' },
              ]}
            />
          </Form.Item>
          <Form.Item name="previousValue" label="Chỉ số đầu kỳ" rules={[{ required: true, message: 'Nhập chỉ số đầu kỳ' }]}>
            <InputNumber style={{ width: '100%' }} min={0} step={0.01} />
          </Form.Item>
          <Form.Item name="currentValue" label="Chỉ số cuối kỳ" rules={[{ required: true, message: 'Nhập chỉ số cuối kỳ' }]}>
            <InputNumber style={{ width: '100%' }} min={0} step={0.01} />
          </Form.Item>
          <Form.Item name="recordedBy" label="Người ghi nhận">
            <Input />
          </Form.Item>
          <Form.Item name="recordedAt" label="Thời điểm ghi nhận">
            <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
          </Form.Item>
        </div>
        <Form.Item name="adjustmentReason" label="Lý do điều chỉnh (nếu chỉ số giảm)">
          <Input.TextArea rows={3} placeholder="Ví dụ: thay công tơ, điều chỉnh sai sót..." />
        </Form.Item>
        <div className="bm-note">
          Chỉ số đầu kỳ được tự động gợi ý từ lần ghi nhận gần nhất của căn hộ và loại công tơ. Bạn có thể điều chỉnh
          nếu cần.
        </div>
      </Form>
    </Drawer>
  )
}
