import { useEffect, useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, InputNumber, Modal, Select, Space, Upload } from 'antd'
import {
  DownloadOutlined,
  PlusOutlined,
  ReloadOutlined,
  UploadOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailLayer, DetailStats } from '../../components/DetailLayer'
import { LocationFilter, emptyLocation, locationQuery, type LocationValue } from '../../components/LocationFilter'
import { StatusTag } from '../../components/StatusTag'
import { useFetch, useLookup } from '../../lib/hooks'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { date, meterTypeLabels, number } from '../../lib/format'
import type { Meter, MeterReading } from '../../types'

interface MeterImportPreviewRow {
  line: number
  apartmentCode: string
  meterCode: string
  meterType: string
  startReading: number
  endReading: number
  consumption: number
  readingDate?: string
  verifiedConflict: boolean
}

interface MeterImportPreview {
  periodId: number
  periodName: string
  total: number
  validCount: number
  errorCount: number
  errors: string[]
  verifiedConflicts: {
    line: number
    apartmentCode: string
    meterCode: string
    meterType: string
    existingEndReading: number
    newEndReading: number
  }[]
  preview: MeterImportPreviewRow[]
}

interface MeterImportResult {
  created: number
  updated: number
  overwritten: number
  skipped: number
  errors: string[]
  total: number
  periodName: string
}

export function MeterReadingsPage() {
  const { message } = AntApp.useApp()
  const { periods } = useUi()
  const [periodId, setPeriodId] = useState<number | null>(null)
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<MeterReading | null>(null)
  const [saving, setSaving] = useState(false)
  const [reject, setReject] = useState<MeterReading | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [detail, setDetail] = useState<MeterReading | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importPeriodId, setImportPeriodId] = useState<number | null>(null)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importPreview, setImportPreview] = useState<MeterImportPreview | null>(null)
  const [importResult, setImportResult] = useState<MeterImportResult | null>(null)
  const [importing, setImporting] = useState(false)
  const [form] = Form.useForm()
  const meters = useLookup<Meter>('/meters')
  useEffect(() => {
    if (periodId == null && periods.length) setPeriodId(periods[0].id)
  }, [periodId, periods])
  const params = locationQuery(location)
  if (periodId) params.set('billingPeriodId', String(periodId))
  const queryString = params.toString()
  const { data, loading, reload } = useFetch<MeterReading[]>(
    `/meter-readings${queryString ? `?${queryString}` : ''}`,
    [periodId, location.buildingId, location.floorId, location.apartmentId],
  )
  const { data: history, loading: historyLoading } = useFetch<MeterReading[]>(
    detail ? `/meter-readings?meterId=${detail.meterId}` : null,
    [detail?.meterId],
  )

  const meterOptions = useMemo(
    () => meters.map((m) => ({ label: `${m.meterCode} · ${m.apartmentCode} · ${meterTypeLabels[m.meterType] ?? m.meterType}`, value: m.id })),
    [meters],
  )

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ billingPeriodId: periodId ?? undefined })
    setOpen(true)
  }

  const openEdit = (record: MeterReading) => {
    setEditing(record)
    form.resetFields()
    form.setFieldsValue({
      meterId: record.meterId,
      billingPeriodId: record.billingPeriodId,
      startReading: record.startReading,
      endReading: record.endReading,
      readingDate: record.readingDate,
      note: record.note,
    })
    setOpen(true)
  }

  const closeForm = () => {
    setOpen(false)
    setEditing(null)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editing) {
        await api.put(`/meter-readings/${editing.id}`, values)
        message.success('Đã cập nhật chỉ số')
      } else {
        await api.post('/meter-readings', values)
        message.success('Đã ghi chỉ số')
      }
      closeForm()
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const verify = async (record: MeterReading) => {
    try {
      await api.patch(`/meter-readings/${record.id}/verify`)
      message.success('Đã duyệt chỉ số')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const submitReject = async () => {
    if (!reject) return
    if (!rejectReason.trim()) {
      message.error('Nhập lý do từ chối')
      return
    }
    try {
      await api.patch(`/meter-readings/${reject.id}/reject`, { reason: rejectReason })
      message.success('Đã từ chối chỉ số')
      setReject(null)
      setRejectReason('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const openImport = () => {
    setImportPeriodId(periodId ?? periods.find((period) => period.status !== 'CLOSED')?.id ?? null)
    setImportFile(null)
    setImportPreview(null)
    setImportResult(null)
    setImportOpen(true)
  }

  const downloadMeterTemplate = async () => {
    try {
      const response = await api.get('/import/template', { params: { type: 'meter-readings' }, responseType: 'blob' })
      const url = URL.createObjectURL(response.data as Blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'mau-nhap-chi-so.xlsx'
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const previewImport = async () => {
    if (!importPeriodId) {
      message.error('Chọn kỳ thanh toán')
      return
    }
    if (!importFile) {
      message.error('Chọn file Excel chỉ số')
      return
    }
    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', importFile)
      const response = await api.post<MeterImportPreview>('/import/meter-readings/preview', formData, {
        params: { billingPeriodId: importPeriodId },
      })
      setImportPreview(response.data)
      setImportResult(null)
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setImporting(false)
    }
  }

  const commitImport = async (overwriteVerified: boolean) => {
    if (!importPeriodId || !importFile) return
    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', importFile)
      const response = await api.post<MeterImportResult>('/import/meter-readings', formData, {
        params: { billingPeriodId: importPeriodId, overwriteVerified },
      })
      setImportResult(response.data)
      setImportPreview(null)
      message.success(
        `Đã nhập kỳ ${response.data.periodName}: ${response.data.created} mới, ${response.data.updated} cập nhật, ${response.data.skipped} bỏ qua`,
      )
      if (response.data.errors?.length) {
        message.warning(`${response.data.errors.length} dòng bị lỗi`)
      }
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setImporting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Chỉ số điện nước"
        subtitle="Ghi nhận và duyệt chỉ số công tơ theo kỳ"
        actions={
          <Space>
            <Select
              style={{ width: 170 }}
              placeholder="Chọn kỳ"
              value={periodId ?? undefined}
              onChange={(v) => setPeriodId(v)}
              options={periods.map((p) => ({ label: p.name, value: p.id }))}
            />
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button icon={<UploadOutlined />} onClick={openImport}>Nhập Excel chỉ số</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Ghi chỉ số</Button>
          </Space>
        }
      />
      <div className="bm-toolbar">
        <LocationFilter value={location} onChange={setLocation} />
      </div>
      <Panel noPadding>
        <DataTable<MeterReading>
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Công tơ', dataIndex: 'meterCode', key: 'meterCode' },
            { title: 'Loại', dataIndex: 'meterType', key: 'meterType', render: (v: string) => meterTypeLabels[v] ?? v },
            { title: 'Đầu', dataIndex: 'startReading', key: 'startReading', render: (v: number) => number(v) },
            { title: 'Cuối', dataIndex: 'endReading', key: 'endReading', render: (v: number) => number(v) },
            { title: 'Tiêu thụ', dataIndex: 'consumption', key: 'consumption', render: (v: number) => number(v) },
            { title: 'Ngày ghi', dataIndex: 'readingDate', key: 'readingDate', render: (v: string) => date(v) },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            {
              title: '', key: 'actions', width: 210,
              render: (_: unknown, record: MeterReading) => {
                if (record.status === 'PENDING') {
                  return (
                    <Space size={4}>
                      <Button size="small" type="link" onClick={() => openEdit(record)}>Sửa</Button>
                      <Button size="small" type="link" onClick={() => verify(record)}>Duyệt</Button>
                      <Button size="small" type="link" danger onClick={() => { setReject(record); setRejectReason('') }}>Từ chối</Button>
                    </Space>
                  )
                }
                if (record.status === 'REJECTED') {
                  return <Button size="small" type="link" onClick={() => openEdit(record)}>Nhập lại</Button>
                }
                return null
              },
            },
          ]}
          data={data ?? []}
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

      <Modal
        open={open}
        title={editing ? (editing.status === 'REJECTED' ? 'Nhập lại chỉ số bị từ chối' : 'Sửa chỉ số công tơ') : 'Ghi chỉ số công tơ'}
        onCancel={closeForm}
        onOk={submit}
        confirmLoading={saving}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="meterId" label="Công tơ" rules={[{ required: true, message: 'Chọn công tơ' }]}>
            <Select showSearch optionFilterProp="label" options={meterOptions} disabled={!!editing} />
          </Form.Item>
          <Form.Item name="billingPeriodId" label="Kỳ" rules={[{ required: true, message: 'Chọn kỳ' }]}>
            <Select options={periods.map((p) => ({ label: p.name, value: p.id }))} disabled={!!editing} />
          </Form.Item>
          <Space style={{ display: 'flex' }}>
            <Form.Item name="startReading" label="Chỉ số đầu" rules={[{ required: true, message: 'Nhập chỉ số đầu' }]} style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
            <Form.Item name="endReading" label="Chỉ số cuối" rules={[{ required: true, message: 'Nhập chỉ số cuối' }]} style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Space>
          <Form.Item name="readingDate" label="Ngày ghi">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={!!reject} title="Từ chối chỉ số" onCancel={() => setReject(null)} onOk={submitReject} okText="Từ chối" okButtonProps={{ danger: true }} cancelText="Hủy">
        <Input.TextArea rows={3} placeholder="Lý do từ chối" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
      </Modal>

      <Modal
        open={importOpen}
        title="Nhập chỉ số điện nước từ Excel"
        onCancel={() => setImportOpen(false)}
        footer={null}
        width={640}
      >
        <div className="bm-import-box">
          <div className="bm-import-steps">
            <div>File Excel (.xlsx/.csv) sheet <strong>ChiSo</strong> gồm các cột:</div>
            <ul>
              <li>buildingCode, floorNumber, apartmentCode, meterType, endReading, readingDate, note</li>
              <li>meterType: ELECTRICITY (Điện) hoặc WATER (Nước). Hệ thống tự lấy chỉ số đầu từ kỳ trước/công tơ và tính tiêu thụ.</li>
            </ul>
          </div>

          <Space wrap>
            <Select
              style={{ width: 230 }}
              placeholder="Chọn kỳ thanh toán"
              value={importPeriodId ?? undefined}
              onChange={(value) => {
                setImportPeriodId(Number(value))
                setImportPreview(null)
                setImportResult(null)
              }}
              options={periods.map((period) => ({
                label: `${period.name}${period.status === 'CLOSED' ? ' (đã đóng)' : ''}`,
                value: period.id,
              }))}
            />
            <Button icon={<DownloadOutlined />} onClick={downloadMeterTemplate}>Tải file mẫu</Button>
            <Upload
              accept=".xlsx,.csv"
              showUploadList={false}
              beforeUpload={(file) => {
                setImportFile(file as File)
                setImportPreview(null)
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
              <div className="bm-import-result-title">Kết quả nhập kỳ {importResult.periodName}</div>
              <div className="bm-import-summary">
                <span>{importResult.created} chỉ số mới</span>
                <span>{importResult.updated} cập nhật</span>
                <span>{importResult.overwritten} ghi đè đã duyệt</span>
                <span>{importResult.skipped} bỏ qua</span>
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

          {importPreview ? (
            <div className="bm-import-result">
              <div className="bm-import-result-title">
                Xem trước kỳ {importPreview.periodName}
              </div>
              <div className="bm-import-summary">
                <span>{importPreview.total} dòng</span>
                <span>{importPreview.validCount} hợp lệ</span>
                {importPreview.errorCount ? (
                  <span className="is-error"><WarningOutlined /> {importPreview.errorCount} lỗi</span>
                ) : null}
                {importPreview.verifiedConflicts.length ? (
                  <span className="is-error">
                    <WarningOutlined /> {importPreview.verifiedConflicts.length} chỉ số đã duyệt (VERIFIED)
                  </span>
                ) : null}
              </div>
              {importPreview.verifiedConflicts.length ? (
                <div className="bm-import-errors">
                  <strong>Các chỉ số đã được duyệt trong kỳ này:</strong>
                  {importPreview.verifiedConflicts.map((item) => (
                    <div key={`${item.meterCode}-${item.line}`}>
                      Dòng {item.line}: {item.apartmentCode} · {item.meterCode} — hiện tại {item.existingEndReading} → mới {item.newEndReading}
                    </div>
                  ))}
                  <div>Bạn có thể chọn “Ghi đè và nhập” hoặc “Bỏ qua và nhập”.</div>
                </div>
              ) : null}
              {importPreview.errors.length ? (
                <ul className="bm-import-errors">
                  {importPreview.errors.slice(0, 8).map((error) => <li key={error}>{error}</li>)}
                  {importPreview.errors.length > 8 ? <li>…và {importPreview.errors.length - 8} lỗi khác</li> : null}
                </ul>
              ) : null}
              {importPreview.preview.length ? (
                <div style={{ marginTop: 8, fontSize: 10.5, lineHeight: 1.6 }}>
                  {importPreview.preview.slice(0, 10).map((row) => (
                    <div key={`${row.line}-${row.meterCode}`}>
                      Dòng {row.line}: {row.apartmentCode} · {row.meterCode} · {number(row.startReading)} → {number(row.endReading)} (tiêu thụ {number(row.consumption)})
                      {row.verifiedConflict ? ' · sẽ ghi đè' : ''}
                    </div>
                  ))}
                  {importPreview.preview.length > 10 ? <div>…và {importPreview.preview.length - 10} dòng khác</div> : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <Button onClick={() => setImportOpen(false)}>Đóng</Button>
            {!importPreview && !importResult ? (
              <Button type="primary" loading={importing} onClick={previewImport}>
                Xem trước
              </Button>
            ) : null}
            {importPreview && !importPreview.verifiedConflicts.length ? (
              <Button
                type="primary"
                loading={importing}
                disabled={!importPreview.validCount}
                onClick={() => void commitImport(false)}
              >
                Bắt đầu nhập ({importPreview.validCount})
              </Button>
            ) : null}
            {importPreview && importPreview.verifiedConflicts.length ? (
              <>
                <Button
                  loading={importing}
                  onClick={() => void commitImport(false)}
                >
                  Bỏ qua và nhập
                </Button>
                <Button
                  type="primary"
                  danger
                  loading={importing}
                  onClick={() => void commitImport(true)}
                >
                  Ghi đè và nhập
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </Modal>

      <DetailLayer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Công tơ ${detail.meterCode}` : ''}
        subtitle={detail ? `Căn hộ ${detail.apartmentCode} · ${meterTypeLabels[detail.meterType] ?? detail.meterType}` : undefined}
        status={detail ? <StatusTag status={detail.status} /> : undefined}
        width={620}
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button type="primary" onClick={() => setDetail(null)}>Đóng</Button>
          </Space>
        }
      >
        {detail ? (
          <>
            <DetailStats
              items={[
                { label: 'Kỳ đang xem', value: detail.periodName },
                { label: 'Đầu kỳ', value: number(detail.startReading) },
                { label: 'Cuối kỳ', value: number(detail.endReading) },
                { label: 'Tiêu thụ', value: number(detail.consumption), tone: 'success' },
              ]}
            />
            <div className="bm-detail-list">
              <div className="bm-detail-line"><strong>Lịch sử đầu tháng / cuối tháng</strong><span>{historyLoading ? 'Đang tải…' : `${history?.length ?? 0} kỳ`}</span></div>
              {(history ?? [])
                .slice()
                .sort((a, b) => (b.readingDate ?? '').localeCompare(a.readingDate ?? ''))
                .map((item) => (
                  <div className="bm-detail-line" key={item.id}>
                    <div>
                      <strong>{item.periodName}</strong>
                      <div>
                        <span>Đầu {number(item.startReading)} → Cuối {number(item.endReading)} · Tiêu thụ {number(item.consumption)}</span>
                      </div>
                      <div><span>Ngày ghi {date(item.readingDate)}</span></div>
                    </div>
                    <StatusTag status={item.status} />
                  </div>
                ))}
              {!historyLoading && !(history ?? []).length ? (
                <div className="bm-level-empty">Công tơ chưa có lịch sử chỉ số.</div>
              ) : null}
            </div>
          </>
        ) : null}
      </DetailLayer>
    </div>
  )
}
