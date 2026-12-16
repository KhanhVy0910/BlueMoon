import { useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, Modal, Segmented, Select, Space, Upload } from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  DownloadOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UploadOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailGrid, DetailLayer } from '../../components/DetailLayer'
import { ApartmentCascade } from '../../components/ApartmentCascade'
import { emptyLocation, type LocationValue } from '../../components/LocationFilter'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { date, dateTime, vehicleTypeLabels } from '../../lib/format'
import type { Vehicle, VehicleRegistration } from '../../types'

interface VehicleImportResult {
  created: number
  updated: number
  skipped: number
  errors: string[]
  total: number
}

export function VehiclesPage() {
  const { message } = AntApp.useApp()
  const { data: vehicles, loading, reload } = useFetch<Vehicle[]>('/vehicles')
  const { data: pending, reload: reloadPending } = useFetch<VehicleRegistration[]>('/vehicle-registrations?status=PENDING')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<Vehicle | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [saving, setSaving] = useState(false)
  const [location, setLocation] = useState<LocationValue>(emptyLocation)
  const [form] = Form.useForm()

  const [rejectTarget, setRejectTarget] = useState<VehicleRegistration | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [acting, setActing] = useState<number | null>(null)

  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [duplicateMode, setDuplicateMode] = useState<'skip' | 'overwrite'>('skip')
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<VehicleImportResult | null>(null)

  const reloadAll = () => {
    reload()
    reloadPending()
  }

  const rows = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (vehicles ?? []).filter((vehicle) => {
      if (!text) return true
      return [
        vehicle.licensePlate,
        vehicle.vehicleType,
        vehicle.brand,
        vehicle.color,
        vehicle.apartmentCode,
        vehicle.residentName,
        vehicle.cardCode,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [query, vehicles])

  const openCreate = () => {
    setEditing(null)
    setLocation(emptyLocation)
    form.resetFields()
    setFormOpen(true)
  }

  const openEdit = async (vehicle: Vehicle) => {
    setEditing(vehicle)
    form.setFieldsValue({
      licensePlate: vehicle.licensePlate,
      vehicleType: vehicle.vehicleType,
      brand: vehicle.brand,
      color: vehicle.color,
    })
    let nextLocation = emptyLocation
    if (vehicle.apartmentId) {
      try {
        const response = await api.get(`/apartments/${vehicle.apartmentId}`)
        const apartment = response.data
        nextLocation = {
          buildingId: apartment.buildingId ?? null,
          floorId: apartment.floorId ?? null,
          apartmentId: apartment.id ?? vehicle.apartmentId ?? null,
        }
      } catch {
        nextLocation = { ...emptyLocation, apartmentId: vehicle.apartmentId }
      }
    }
    setLocation(nextLocation)
    setFormOpen(true)
  }

  const submitVehicle = async () => {
    try {
      const values = await form.validateFields()
      if (!location.apartmentId) {
        message.error('Vui lòng chọn tòa nhà, tầng và căn hộ')
        return
      }
      setSaving(true)
      const payload = {
        licensePlate: values.licensePlate,
        vehicleType: values.vehicleType,
        brand: values.brand,
        color: values.color,
        apartmentId: location.apartmentId,
      }
      if (editing) {
        await api.put(`/vehicles/${editing.id}`, payload)
        message.success('Đã cập nhật phương tiện')
      } else {
        await api.post('/vehicles', payload)
        message.success('Đã thêm phương tiện và gắn với căn hộ')
      }
      setFormOpen(false)
      reloadAll()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const approveRequest = async (record: VehicleRegistration) => {
    setActing(record.id)
    try {
      await api.patch(`/vehicle-registrations/${record.id}/approve`)
      message.success('Đã duyệt yêu cầu đăng ký xe')
      reloadAll()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setActing(null)
    }
  }

  const submitReject = async () => {
    if (!rejectTarget) return
    if (!rejectReason.trim()) {
      message.error('Nhập lý do từ chối')
      return
    }
    setActing(rejectTarget.id)
    try {
      await api.patch(`/vehicle-registrations/${rejectTarget.id}/reject`, { reason: rejectReason })
      message.success('Đã từ chối yêu cầu')
      setRejectTarget(null)
      setRejectReason('')
      reloadAll()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setActing(null)
    }
  }

  const openImport = () => {
    setImportFile(null)
    setImportResult(null)
    setDuplicateMode('skip')
    setImportOpen(true)
  }

  const downloadTemplate = async () => {
    try {
      const response = await api.get('/import/template', { params: { type: 'vehicles' }, responseType: 'blob' })
      const url = URL.createObjectURL(response.data as Blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'mau-nhap-phuong-tien.xlsx'
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const submitImport = async () => {
    if (!importFile) {
      message.error('Chọn file Excel cần nhập')
      return
    }
    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', importFile)
      const response = await api.post<VehicleImportResult>('/import/vehicles', formData, {
        params: { overwrite: duplicateMode === 'overwrite' },
      })
      setImportResult(response.data)
      message.success(`Đã nhập xe: ${response.data.created} mới, ${response.data.updated} cập nhật, ${response.data.skipped} bỏ qua`)
      reloadAll()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setImporting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Phương tiện"
        subtitle="Tổng hợp tất cả xe trong tòa nhà, gắn căn hộ và duyệt yêu cầu đăng ký xe"
        actions={
          <Space>
            <Button icon={<UploadOutlined />} onClick={openImport}>Nhập Excel</Button>
            <Button icon={<ReloadOutlined />} onClick={reloadAll}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm phương tiện</Button>
          </Space>
        }
      />

      {pending?.length ? (
        <Panel
          title={`Yêu cầu đăng ký xe chờ duyệt (${pending.length})`}
          subtitle="Cư dân gửi yêu cầu thêm xe cho căn hộ — duyệt ngay tại đây"
          className="bm-pending-panel"
        >
          <div className="bm-operation-list">
            {pending.map((request) => (
              <div className="bm-operation-row" key={request.id}>
                <div>
                  <div className="bm-operation-title">
                    {request.licensePlate} · {vehicleTypeLabels[request.vehicleType] ?? request.vehicleType}
                  </div>
                  <div className="bm-operation-meta">
                    Căn {request.apartmentCode} · {request.residentName}
                    {request.startDate ? ` · Từ ${date(request.startDate)}` : ''}
                    {request.note ? ` · ${request.note}` : ''}
                  </div>
                </div>
                <Space size={6}>
                  <Button
                    size="small"
                    type="primary"
                    icon={<CheckOutlined />}
                    loading={acting === request.id}
                    onClick={() => approveRequest(request)}
                  >
                    Duyệt
                  </Button>
                  <Button
                    size="small"
                    danger
                    icon={<CloseOutlined />}
                    disabled={acting === request.id}
                    onClick={() => {
                      setRejectTarget(request)
                      setRejectReason('')
                    }}
                  >
                    Từ chối
                  </Button>
                </Space>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      <div className="bm-toolbar">
        <div className="bm-toolbar-right" />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm biển số, căn hộ, cư dân, thẻ xe..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 290 }}
          />
        </div>
      </div>

      <Panel noPadding>
        <DataTable<Vehicle>
          columns={[
            { title: 'Biển số', dataIndex: 'licensePlate', key: 'licensePlate' },
            { title: 'Loại xe', dataIndex: 'vehicleType', key: 'vehicleType', render: (value: string) => vehicleTypeLabels[value] ?? value },
            { title: 'Hãng / màu', key: 'info', render: (_: unknown, record: Vehicle) => [record.brand, record.color].filter(Boolean).join(' · ') || '—' },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode', render: (value: string) => value || '—' },
            { title: 'Cư dân', dataIndex: 'residentName', key: 'residentName', render: (value: string) => value || '—' },
            {
              title: 'Thẻ xe',
              dataIndex: 'cardCode',
              key: 'cardCode',
              render: (value: string) => value || <span className="bm-muted">Chưa cấp</span>,
            },
            {
              title: 'Đăng ký',
              dataIndex: 'registrationStatus',
              key: 'registrationStatus',
              render: (value: string) => (value ? <StatusTag status={value} /> : '—'),
            },
            {
              title: '',
              key: 'actions',
              width: 80,
              render: (_: unknown, record: Vehicle) => (
                <Button
                  size="small"
                  type="link"
                  icon={<EditOutlined />}
                  onClick={(event) => {
                    event.stopPropagation()
                    void openEdit(record)
                  }}
                >
                  Sửa
                </Button>
              ),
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
        title={detail ? `Xe ${detail.licensePlate}` : ''}
        subtitle={detail ? `${vehicleTypeLabels[detail.vehicleType] ?? detail.vehicleType}${detail.apartmentCode ? ` · Căn hộ ${detail.apartmentCode}` : ''}` : undefined}
        status={detail?.registrationStatus ? <StatusTag status={detail.registrationStatus} /> : undefined}
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setDetail(null)}>Đóng</Button>
            {detail ? (
              <Button
                type="primary"
                onClick={() => {
                  const target = detail
                  setDetail(null)
                  void openEdit(target)
                }}
              >
                Sửa phương tiện
              </Button>
            ) : null}
          </Space>
        }
      >
        {detail ? (
          <DetailGrid
            items={[
              { label: 'Biển số', value: detail.licensePlate },
              { label: 'Loại xe', value: vehicleTypeLabels[detail.vehicleType] ?? detail.vehicleType },
              { label: 'Hãng xe', value: detail.brand },
              { label: 'Màu sắc', value: detail.color },
              { label: 'Căn hộ', value: detail.apartmentCode || '—' },
              { label: 'Cư dân', value: detail.residentName || '—' },
              { label: 'Thẻ xe', value: detail.cardCode || 'Chưa cấp' },
              { label: 'Trạng thái đăng ký', value: detail.registrationStatus || '—' },
              { label: 'Tạo lúc', value: detail.createdAt ? dateTime(detail.createdAt) : '—' },
            ]}
          />
        ) : null}
      </DetailLayer>

      <Modal
        open={formOpen}
        title={editing ? 'Sửa phương tiện' : 'Thêm phương tiện'}
        onCancel={() => setFormOpen(false)}
        onOk={submitVehicle}
        confirmLoading={saving}
        okText="Lưu"
        cancelText="Hủy"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="licensePlate" label="Biển số" rules={[{ required: true, message: 'Nhập biển số' }]}>
            <Input placeholder="Ví dụ: 29B-12345" />
          </Form.Item>
          <Form.Item name="vehicleType" label="Loại xe" rules={[{ required: true, message: 'Chọn loại xe' }]}>
            <Select
              options={[
                { label: 'Xe máy', value: 'MOTORBIKE' },
                { label: 'Ô tô', value: 'CAR' },
                { label: 'Xe máy điện', value: 'ELECTRIC_MOTORBIKE' },
                { label: 'Xe đạp điện', value: 'ELECTRIC_BICYCLE' },
              ]}
            />
          </Form.Item>
          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item name="brand" label="Hãng xe" style={{ flex: 1 }}>
              <Input />
            </Form.Item>
            <Form.Item name="color" label="Màu sắc" style={{ flex: 1 }}>
              <Input />
            </Form.Item>
          </Space>
          <div style={{ marginBottom: 6 }}>
            <div className="bm-field-label" style={{ marginBottom: 6 }}>Gắn với căn hộ (bắt buộc)</div>
            <ApartmentCascade value={location} onChange={setLocation} />
          </div>
          <div className="bm-import-hint">
            Hệ thống tự gán chủ xe là chủ hộ/cư dân chính của căn hộ. Xe chưa được duyệt trong trường hợp này có hiệu lực ngay.
          </div>
        </Form>
      </Modal>

      <Modal
        open={!!rejectTarget}
        title={rejectTarget ? `Từ chối yêu cầu xe ${rejectTarget.licensePlate}` : 'Từ chối yêu cầu'}
        onCancel={() => setRejectTarget(null)}
        onOk={submitReject}
        confirmLoading={acting === rejectTarget?.id}
        okText="Từ chối"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
      >
        <Input.TextArea
          rows={3}
          placeholder="Lý do từ chối"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
        />
      </Modal>

      <Modal
        open={importOpen}
        title="Nhập phương tiện từ Excel"
        onCancel={() => setImportOpen(false)}
        onOk={submitImport}
        confirmLoading={importing}
        okText="Bắt đầu nhập"
        cancelText="Đóng"
        width={620}
      >
        <div className="bm-import-box">
          <div className="bm-import-steps">
            <div>File Excel (.xlsx/.csv) sheet <strong>PhuongTien</strong> gồm các cột:</div>
            <ul>
              <li>licensePlate, vehicleType, brand, color, buildingCode, floorNumber, apartmentCode, residentCode, note</li>
              <li>residentCode bỏ trống → tự gán chủ hộ/cư dân chính của căn hộ. Tòa/tầng/căn hộ phải khớp dữ liệu mặt bằng.</li>
            </ul>
          </div>
          <Space wrap>
            <span className="bm-field-label" style={{ marginBottom: 0 }}>Khi trùng biển số:</span>
            <Segmented
              value={duplicateMode}
              onChange={(value) => setDuplicateMode(value as 'skip' | 'overwrite')}
              options={[
                { label: 'Bỏ qua', value: 'skip' },
                { label: 'Ghi đè', value: 'overwrite' },
              ]}
            />
          </Space>
          <Space wrap>
            <Button icon={<DownloadOutlined />} onClick={downloadTemplate}>Tải file mẫu</Button>
            <Upload
              accept=".xlsx,.csv"
              showUploadList={false}
              beforeUpload={(file) => {
                setImportFile(file as File)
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
              <div className="bm-import-summary">
                <span>{importResult.created} xe mới</span>
                <span>{importResult.updated} cập nhật</span>
                <span>{importResult.skipped} bỏ qua do trùng</span>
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
        </div>
      </Modal>
    </div>
  )
}
