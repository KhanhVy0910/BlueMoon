import { useState, type ReactNode } from 'react'
import { App as AntApp, Button, Popconfirm, Space } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { PageHeader } from './PageHeader'
import { Panel } from './Panel'
import { DataTable } from './DataTable'
import { CrudDrawer, type FieldDef } from './CrudDrawer'
import { useFetch } from '../lib/hooks'
import { api, errorMessage } from '../lib/api'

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
  extraActions?: (record: T, reload: () => void) => ReactNode
  canEdit?: boolean
  canCreate?: boolean
  canDelete?: boolean
  createTitle?: string
  editTitle?: string
  width?: number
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
  extraActions,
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
          data={data ?? []}
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Panel>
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
