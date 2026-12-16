import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntApp, Button, Form, Input, Modal, Select, Space, Upload } from 'antd'
import {
  DownloadOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UploadOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { KpiCard } from '../../components/KpiCard'
import { StatusTag } from '../../components/StatusTag'
import { useFetch, useLookup } from '../../lib/hooks'
import { api, errorMessage, uploadFile } from '../../lib/api'
import type { Apartment, Household, Resident } from '../../types'

interface ResidentImportResult {
  created: number
  updated: number
  total: number
  errors: string[]
}

export function ResidentsHierarchyPage() {
  const navigate = useNavigate()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Household[]>('/households')
  const { data: residents, reload: reloadResidents } = useFetch<Resident[]>('/residents')
  const apartments = useLookup<Apartment>('/apartments')
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<ResidentImportResult | null>(null)

  const list = useMemo(() => {
    const text = query.trim().toLowerCase()
    return (data ?? []).filter((item) => {
      if (!text) return true
      return [item.householdCode, item.apartmentCode, item.headName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text))
    })
  }, [data, query])

  const totals = useMemo(() => {
    const items = data ?? []
    const activeHouseholds = items.filter((item) => item.status === 'ACTIVE')
    const activeIds = new Set(activeHouseholds.map((item) => item.id))
    const activeResidents = (residents ?? []).filter(
      (resident) => resident.status === 'ACTIVE' && resident.householdId != null && activeIds.has(resident.householdId),
    ).length
    const apartmentsWithHousehold = new Set(activeHouseholds.map((item) => item.apartmentId)).size
    return {
      activeHouseholds: activeHouseholds.length,
      activeResidents,
      apartmentsWithHousehold,
    }
  }, [data, residents])

  const openCreate = () => {
    form.resetFields()
    setModalOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/households', { apartmentId: values.apartmentId, status: 'ACTIVE' })
      message.success('Đã tạo hộ gia đình')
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
      const response = await api.get('/import/template', { params: { type: 'residents' }, responseType: 'blob' })
      const url = URL.createObjectURL(response.data as Blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'mau-nhap-cu-dan.xlsx'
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
      const result = (await uploadFile('/import/residents', importFile)) as ResidentImportResult
      setImportResult(result)
      message.success(`Đã nhập ${result.created} cư dân mới, ${result.updated} cập nhật`)
      reload()
      reloadResidents()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setImporting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Quản lý cư dân"
        subtitle="Chọn hộ gia đình để xem thành viên và hồ sơ từng cư dân"
        actions={
          <Space>
            <Button icon={<UploadOutlined />} onClick={openImport}>Nhập Excel cư dân</Button>
            <Button icon={<ReloadOutlined />} onClick={() => { reload(); reloadResidents() }}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo hộ</Button>
          </Space>
        }
      />

      <div className="bm-finance-kpis">
        <KpiCard label="Hộ đang hoạt động" value={totals.activeHouseholds} sub="Hộ có cư dân sinh sống" icon={<TeamOutlined />} tone="green" loading={loading} />
        <KpiCard label="Cư dân đang cư trú" value={totals.activeResidents} sub="Đang hoạt động trong các hộ" icon={<TeamOutlined />} tone="teal" loading={loading} />
        <KpiCard label="Căn hộ có hộ" value={totals.apartmentsWithHousehold} sub="Căn hộ đang có hộ hoạt động" icon={<TeamOutlined />} tone="blue" loading={loading} />
      </div>

      <div className="bm-toolbar">
        <div className="bm-toolbar-right" />
        <div className="bm-toolbar-right">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm hộ, căn hộ hoặc chủ hộ..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ width: 280 }}
          />
        </div>
      </div>

      <Panel>
        <div className="bm-level-grid">
          {list.map((household) => (
            <div
              key={household.id}
              className="bm-level-card"
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/admin/residents/households/${household.id}`)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  navigate(`/admin/residents/households/${household.id}`)
                }
              }}
            >
              <div className="bm-level-card-head">
                <div>
                  <div className="bm-level-card-title">Hộ {household.householdCode}</div>
                  <div className="bm-level-card-sub">
                    Căn hộ {household.apartmentCode || '—'} · Chủ hộ {household.headName || 'Chưa có'}
                  </div>
                </div>
                <StatusTag status={household.status} />
              </div>
              <div className="bm-level-card-stats">
                <div className="bm-level-card-stat">
                  <span>Thành viên</span>
                  <strong>{household.memberCount ?? 0}</strong>
                </div>
              </div>
              <div className="bm-level-card-foot">
                <span>{household.status === 'ACTIVE' ? 'Hộ đang hoạt động' : 'Hộ đã đóng'}</span>
              </div>
            </div>
          ))}
          {!loading && !list.length ? <div className="bm-level-empty">Không có hộ gia đình phù hợp.</div> : null}
        </div>
      </Panel>

      <Modal
        open={modalOpen}
        title="Tạo hộ gia đình"
        onCancel={() => setModalOpen(false)}
        onOk={submit}
        confirmLoading={saving}
        okText="Tạo"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="apartmentId" label="Căn hộ" rules={[{ required: true, message: 'Chọn căn hộ' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Chọn căn hộ chưa có hộ đang hoạt động"
              options={apartments.map((apartment) => ({
                label: `${apartment.apartmentCode}${apartment.headName ? ` · ${apartment.headName}` : ''}`,
                value: apartment.id,
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={importOpen}
        title="Nhập cư dân từ Excel"
        onCancel={() => setImportOpen(false)}
        onOk={submitImport}
        confirmLoading={importing}
        okText="Bắt đầu nhập"
        cancelText="Đóng"
        width={600}
      >
        <div className="bm-import-box">
          <div className="bm-import-steps">
            <div>Cột trong file Excel (.xlsx/.csv):</div>
            <ul>
              <li>residentCode, fullName, idNumber, dob, gender, phone, email, relationshipToHead, residenceType</li>
              <li><strong>buildingCode, floorNumber, apartmentCode</strong> — bắt buộc phải khớp dữ liệu đã có ở Quản lý mặt bằng</li>
            </ul>
            <div>
              Dòng có tòa/tầng/căn hộ không tồn tại hoặc không khớp sẽ bị bỏ qua và báo lỗi. Căn hộ chưa có hộ hoạt động sẽ tự được tạo hộ mới.
            </div>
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
              <div className="bm-import-summary">
                <span>{importResult.created} cư dân mới</span>
                <span>{importResult.updated} cập nhật</span>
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
