import { useState, type ReactNode } from 'react'
import { App as AntApp, Button, Popconfirm, Space } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { PageHeader } from './PageHeader'
import { Panel } from './Panel'
import { DataTable } from './DataTable'
import { CrudDrawer, type FieldDef } from './CrudDrawer'
import { DetailGrid, DetailLayer, DetailTabs } from './DetailLayer'
import { StatusTag } from './StatusTag'
import { useFetch } from '../lib/hooks'
import { api, errorMessage } from '../lib/api'
import { date, dateTime } from '../lib/format'

interface EntityPageProps<T extends { id: number }> {
  title: string
  subtitle?: string
  listUrl: string
  fields: FieldDef[]
  columns: ColumnsType<T>
  createUrl?: string
  updateUrl?: (id: number) => string
  deleteUrl?: (id: number) => string
  initialValues?: (record: T) => Record<string, unknown>
  toolbar?: ReactNode
  filterItem?: (record: T) => boolean
  extraActions?: (record: T, reload: () => void) => ReactNode
  detailTitle?: (record: T) => string
  detailExtra?: (record: T, reload: () => void, close: () => void) => ReactNode
  canEdit?: boolean
  canCreate?: boolean
  canDelete?: boolean
  createTitle?: string
  editTitle?: string
  width?: number
}

const recordValue = (record: unknown, key: string) => (record as Record<string, unknown>)[key]

const displayValue = (field: FieldDef, record: unknown) => {
  const raw = recordValue(record, field.name)
  if (raw === null || raw === undefined || raw === '') return '—'
  if (field.type === 'select' && field.options) {
    const option = field.options.find((item) => String(item.value) === String(raw))
    return option?.label ?? String(raw)
  }
  if (field.type === 'switch') return raw ? 'Có' : 'Không'
  if (field.type === 'date' || field.type === 'datetime') return date(String(raw))
  if (typeof raw === 'number') return new Intl.NumberFormat('vi-VN').format(raw)
  return String(raw)
}

const defaultTitle = (record: unknown) => {
  const candidates = ['fullName', 'name', 'title', 'buildingName', 'householdCode', 'residentCode', 'cardCode', 'licensePlate', 'meterCode', 'apartmentCode', 'invoiceNumber', 'paymentNumber', 'code']
  for (const key of candidates) {
    const value = recordValue(record, key)
    if (value !== null && value !== undefined && String(value).trim() !== '') return String(value)
  }
  return `#${recordValue(record, 'id') ?? ''}`
}

const defaultSubtitle = (record: unknown) => {
  const parts: string[] = []
  const apartmentCode = recordValue(record, 'apartmentCode')
  const buildingCode = recordValue(record, 'buildingCode')
  const householdCode = recordValue(record, 'householdCode')
  const residentCode = recordValue(record, 'residentCode')
  const licensePlate = recordValue(record, 'licensePlate')
  if (apartmentCode) parts.push(`Căn hộ ${apartmentCode}`)
  if (buildingCode) parts.push(`Tòa ${buildingCode}`)
  if (householdCode) parts.push(`Hộ ${householdCode}`)
  if (residentCode) parts.push(String(residentCode))
  if (licensePlate) parts.push(String(licensePlate))
  return parts.join(' · ')
}

export function EntityPage<T extends { id: number }>({
  title,
  subtitle,
  listUrl,
  fields,
  columns,
  createUrl,
  updateUrl,
  deleteUrl,
  initialValues,
  toolbar,
  filterItem,
  extraActions,
  detailTitle,
  detailExtra,
  canEdit = true,
  canCreate = true,
  canDelete = false,
  createTitle,
  editTitle,
  width,
}: EntityPageProps<T>) {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<T[]>(listUrl)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<T | null>(null)
  const [detail, setDetail] = useState<T | null>(null)
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setOpen(true)
  }

  const openEdit = (record: T) => {
    setEditing(record)
    setOpen(true)
  }

  const submit = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing && updateUrl) {
        await api.put(updateUrl(editing.id), values)
        message.success('Cập nhật thành công')
      } else if (createUrl) {
        await api.post(createUrl, values)
        message.success('Tạo mới thành công')
      }
      setOpen(false)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (record: T) => {
    if (!deleteUrl) return
    try {
      await api.delete(deleteUrl(record.id))
      message.success('Đã xóa')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const mergedColumns: ColumnsType<T> = [
    ...columns,
    ...(canEdit || extraActions || canDelete
      ? [
          {
            title: '',
            key: '__actions',
            fixed: 'right' as const,
            width: 160,
            render: (_: unknown, record: T) => (
              <Space size={4}>
                {extraActions ? extraActions(record, reload) : null}
                {canEdit && updateUrl ? (
                  <Button size="small" type="link" onClick={() => openEdit(record)}>
                    Sửa
                  </Button>
                ) : null}
                {canDelete && deleteUrl ? (
                  <Popconfirm title="Xóa bản ghi này?" okText="Xóa" cancelText="Hủy" onConfirm={() => remove(record)}>
                    <Button size="small" type="link" danger>
                      Xóa
                    </Button>
                  </Popconfirm>
                ) : null}
              </Space>
            ),
          },
        ]
      : []),
  ]

  const detailFields = detail
    ? fields.map((field) => ({ label: field.label, value: displayValue(field, detail) }))
    : []
  if (detail) {
    const createdAt = recordValue(detail, 'createdAt')
    const updatedAt = recordValue(detail, 'updatedAt')
    if (createdAt) detailFields.push({ label: 'Tạo lúc', value: dateTime(String(createdAt)) })
    if (updatedAt) detailFields.push({ label: 'Cập nhật', value: dateTime(String(updatedAt)) })
  }

  const detailStatus = detail ? recordValue(detail, 'status') : null
  const detailTitleText = detail ? detailTitle ? detailTitle(detail) : defaultTitle(detail) : ''
  const rawSubtitle = detail ? defaultSubtitle(detail) : ''
  const detailSubtitleText = rawSubtitle && rawSubtitle !== detailTitleText ? rawSubtitle : undefined

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Space>
            {toolbar}
            <Button icon={<ReloadOutlined />} onClick={reload}>
              Làm mới
            </Button>
            {canCreate && createUrl ? (
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                Thêm mới
              </Button>
            ) : null}
          </Space>
        }
      />
      <Panel noPadding>
        <DataTable<T>
          columns={mergedColumns}
          data={filterItem ? (data ?? []).filter(filterItem) : (data ?? [])}
          loading={loading}
          pagination={{ pageSize: 10 }}
          onRow={(record) => ({
            style: { cursor: 'pointer' },
            onClick: (event) => {
              const target = event.target as HTMLElement
              if (target.closest('button, a, input, .ant-select, .ant-switch, .ant-popconfirm, .ant-table-selection-column')) return
              setDetail(record)
            },
          })}
        />
      </Panel>

      <DetailLayer
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detailTitleText}
        subtitle={detailSubtitleText}
        status={detailStatus ? <StatusTag status={String(detailStatus)} /> : undefined}
        width={540}
        footer={
          detail ? (
            <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
              {extraActions
                ? extraActions(detail, () => {
                    reload()
                    setDetail(null)
                  })
                : null}
              {canEdit && updateUrl ? (
                <Button
                  onClick={() => {
                    const target = detail
                    setDetail(null)
                    openEdit(target)
                  }}
                >
                  Sửa
                </Button>
              ) : null}
              {canDelete && deleteUrl ? (
                <Popconfirm
                  title="Xóa bản ghi này?"
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={() => {
                    void remove(detail)
                    setDetail(null)
                  }}
                >
                  <Button danger>Xóa</Button>
                </Popconfirm>
              ) : null}
              <Button type="primary" onClick={() => setDetail(null)}>
                Đóng
              </Button>
            </Space>
          ) : null
        }
      >
        <DetailTabs
          items={[
            {
              key: 'info',
              label: 'Thông tin',
              children: <DetailGrid items={detailFields} />,
            },
            ...(detail && detailExtra
              ? [
                  {
                    key: 'related',
                    label: 'Liên quan',
                    children: detailExtra(detail, reload, () => setDetail(null)),
                  },
                ]
              : []),
          ]}
        />
      </DetailLayer>

      <CrudDrawer
        open={open}
        title={editing ? editTitle ?? `Sửa ${title.toLowerCase()}` : createTitle ?? `Thêm ${title.toLowerCase()}`}
        fields={fields}
        initialValues={editing && initialValues ? initialValues(editing) : null}
        onClose={() => setOpen(false)}
        onSubmit={submit}
        loading={saving}
        width={width}
      />
    </div>
  )
}
