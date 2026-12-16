import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntApp, Button, Form, Input, Modal, Space, Tooltip, Upload } from 'antd'
import {
  BankOutlined,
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
import { KpiCard } from '../../components/KpiCard'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage, uploadFile } from '../../lib/api'
import type { Building } from '../../types'

interface BuildingImportResult {
  buildingCode: string
  buildingCreated: boolean
  apartmentsCreated: number
  apartmentsUpdated: number
  residentsCreated: number
  residentsUpdated: number
  created: number
  updated: number
  errors: string[]
  total: number
}

export function PropertyBuildingsPage() {
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Building[]>('/buildings')
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Building | null>(null)
  const [saving, setSaving] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<BuildingImportResult | null>(null)
  const [form] = Form.useForm()

  const buildings = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (data ?? []).filter((item) => {
      if (!text) return true
      return [item.code, item.name].filter(Boolean).some((value) => String(value).toLowerCase().includes(text))
    })
  }, [data, query])

  const totals = useMemo(() => {
    const list = data ?? []
    return {
      count: list.length,
      apartments: list.reduce((sum, item) => sum + (item.apartmentCount ?? 0), 0),
      occupied: list.reduce((sum, item) => sum + (item.occupied ?? 0), 0),
      vacant: list.reduce((sum, item) => sum + (item.vacant ?? 0), 0),
    }
  }, [data])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (building: Building) => {
    setEditing(building)
    form.setFieldsValue({ code: building.code, name: building.name, note: building.note })
    setModalOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editing) {
        await api.put(`/buildings/${editing.id}`, { name: values.name, note: values.note })
        message.success('Đã cập nhật tòa nhà')
      } else {
        await api.post('/buildings', values)
        message.success('Đã thêm tòa nhà')
      }
      setModalOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const openImport = () => {
    setImportFile(null)
    setImportResult(null)
    setImportOpen(true)
  }

  const downloadTemplate = async () => {
    try {
      const response = await api.get('/import/template', { params: { type: 'building' }, responseType: 'blob' })
      const url = URL.createObjectURL(response.data as Blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'mau-nhap-toa-nha.xlsx'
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
      const data = (await uploadFile('/import/building', importFile)) as BuildingImportResult
      setImportResult(data)
      message.success(`Đã nhập tòa ${data.buildingCode}`)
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
        title="Quản lý mặt bằng"
        subtitle="Chọn tòa nhà để đi sâu vào tầng, căn hộ và cư dân"
        actions={
          <Space>
            <Button icon={<UploadOutlined />} onClick={openImport}>Nhập Excel</Button>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm tòa nhà</Button>
          </Space>
        }
      />

      <div className="bm-finance-kpis">
        <KpiCard label="Tòa nhà" value={totals.count} sub="Đang quản lý" icon={<BankOutlined />} tone="blue" loading={loading} />
        <KpiCard label="Tổng căn hộ" value={totals.apartments} sub={`${totals.occupied} đang sử dụng`} icon={<BankOutlined />} tone="teal" loading={loading} />
        <KpiCard label="Căn trống" value={totals.vacant} sub="Sẵn sàng khai thác" icon={<BankOutlined />} tone="green" loading={loading} />
      </div>

      <div className="bm-toolbar">
        <div className="bm-toolbar-right" />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm tòa nhà theo mã hoặc tên..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 260 }}
          />
        </div>
      </div>

      <Panel>
        <div className="bm-level-grid">
          {buildings.map((building) => (
            <div
              key={building.id}
              className="bm-level-card"
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/admin/buildings/${building.id}`)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  navigate(`/admin/buildings/${building.id}`)
                }
              }}
            >
              <div className="bm-level-card-head">
                <div>
                  <div className="bm-level-card-title">Tòa {building.code}</div>
                  <div className="bm-level-card-sub">{building.name}</div>
                </div>
                <StatusTag status={building.status} />
              </div>
              <div className="bm-level-card-stats">
                <div className="bm-level-card-stat">
                  <span>Tầng</span>
                  <strong>{building.floorCount ?? 0}</strong>
                </div>
                <div className="bm-level-card-stat">
                  <span>Đang ở</span>
                  <strong className="is-lime">{building.occupied ?? 0}</strong>
                </div>
                <div className="bm-level-card-stat">
                  <span>Trống</span>
                  <strong>{building.vacant ?? 0}</strong>
                </div>
              </div>
              <div className="bm-level-card-foot">
                <span>{building.apartmentCount ?? 0} căn hộ</span>
                <Tooltip title="Sửa thông tin tòa nhà">
                  <Button
                    size="small"
                    type="text"
                    icon={<EditOutlined />}
                    onClick={(event) => {
                      event.stopPropagation()
                      openEdit(building)
                    }}
                  />
                </Tooltip>
              </div>
            </div>
          ))}
          {!loading && !buildings.length ? <div className="bm-level-empty">Không có tòa nhà phù hợp.</div> : null}
        </div>
      </Panel>

      <Modal
        open={modalOpen}
        title={editing ? 'Sửa tòa nhà' : 'Thêm tòa nhà'}
        onCancel={() => setModalOpen(false)}
        onOk={submit}
        confirmLoading={saving}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="Mã tòa nhà" rules={[{ required: true, message: 'Nhập mã tòa nhà' }]}>
            <Input disabled={Boolean(editing)} placeholder="Ví dụ: A" />
          </Form.Item>
          <Form.Item name="name" label="Tên tòa nhà" rules={[{ required: true, message: 'Nhập tên tòa nhà' }]}>
            <Input placeholder="Ví dụ: Tòa A" />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
          {!editing ? (
            <div className="bm-import-hint">
              Muốn tạo nhanh tòa nhà kèm căn hộ và cư dân?{' '}
              <a
                onClick={() => {
                  setModalOpen(false)
                  openImport()
                }}
              >
                Nhập từ file Excel
              </a>
            </div>
          ) : null}
        </Form>
      </Modal>

      <Modal
        open={importOpen}
        title="Nhập tòa nhà từ Excel"
        onCancel={() => setImportOpen(false)}
        onOk={submitImport}
        confirmLoading={importing}
        okText="Bắt đầu nhập"
        cancelText="Đóng"
        width={600}
      >
        <div className="bm-import-box">
          <div className="bm-import-steps">
            <div>File Excel (.xlsx) gồm 3 sheet:</div>
            <ul>
              <li><strong>ToaNha</strong>: code, name, note, status</li>
              <li><strong>CanHo</strong>: floorNumber, apartmentCode, area, apartmentType, status, note</li>
              <li><strong>CuDan</strong>: residentCode, fullName, idNumber, dob, gender, phone, email, relationshipToHead, residenceType, floorNumber, apartmentCode</li>
            </ul>
            <div>Hệ thống sẽ tự tạo tòa, tầng, căn hộ và kiểm tra cư dân khớp với căn hộ/tầng trong tòa.</div>
          </div>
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
              <div className="bm-import-result-title">Kết quả nhập tòa {importResult.buildingCode}</div>
              <div className="bm-import-summary">
                <span>{importResult.apartmentsCreated} căn mới</span>
                <span>{importResult.apartmentsUpdated} căn cập nhật</span>
                <span>{importResult.residentsCreated} cư dân mới</span>
                <span>{importResult.residentsUpdated} cư dân cập nhật</span>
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
