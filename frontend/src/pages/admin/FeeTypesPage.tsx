import { useMemo, useState } from 'react'
import { App as AntApp, Button, Input, Select, Space, Switch } from 'antd'
import { EditOutlined, PlusOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, feeCategoryLabels, feeFormulaLabels, money } from '../../lib/format'
import type { FeeType } from '../../types'

export function FeeTypesPage() {
  const { user } = useAuth()
  const { message, modal } = AntApp.useApp()
  const { data, loading, reload } = useFetch<FeeType[]>('/fee-types')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<FeeType | null>(null)
  const [saving, setSaving] = useState(false)
  const canWrite = user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT'

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!category || item.category === category) &&
          (!status || item.status === status) &&
          (!search ||
            item.code.toLowerCase().includes(search.toLowerCase()) ||
            item.name.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, category, status, search],
  )

  const fields: FieldDef[] = [
    { name: 'code', label: 'Mã phí', required: true, placeholder: 'FEE-MGMT' },
    { name: 'name', label: 'Tên phí', required: true, placeholder: 'Phí quản lý' },
    {
      name: 'category',
      label: 'Loại phí',
      type: 'select',
      required: true,
      options: Object.entries(feeCategoryLabels).map(([value, label]) => ({ value, label })),
    },
    { name: 'unit', label: 'Đơn vị tính', required: true, placeholder: 'm², kWh, tháng...' },
    {
      name: 'formula',
      label: 'Cách tính',
      type: 'select',
      required: true,
      options: Object.entries(feeFormulaLabels).map(([value, label]) => ({ value, label })),
    },
    { name: 'unitPrice', label: 'Đơn giá (VND)', type: 'number', required: true, min: 0, step: 1000 },
    { name: 'startDate', label: 'Ngày bắt đầu áp dụng', type: 'date', required: true },
    { name: 'endDate', label: 'Ngày kết thúc', type: 'date' },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      required: true,
      options: [
        { label: 'Đang hoạt động', value: 'ACTIVE' },
        { label: 'Ngừng hoạt động', value: 'INACTIVE' },
      ],
    },
  ]

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/fee-types/${editing.id}`, values)
        message.success('Cập nhật danh mục phí thành công')
      } else {
        await api.post('/fee-types', values)
        message.success('Thêm danh mục phí thành công')
      }
      setDrawerOpen(false)
      setEditing(null)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const toggle = (record: FeeType, checked: boolean) => {
    modal.confirm({
      title: checked ? 'Kích hoạt lại danh mục phí?' : 'Ngừng áp dụng danh mục phí?',
      content:
        'Các hóa đơn đã phát hành sẽ giữ nguyên đơn giá và giá trị tại thời điểm lập. Thay đổi chỉ áp dụng cho hóa đơn mới.',
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await api.patch(`/fee-types/${record.id}/status`, { status: checked ? 'ACTIVE' : 'INACTIVE' })
          message.success('Cập nhật trạng thái thành công')
          reload()
        } catch (error) {
          message.error(errorMessage(error))
        }
      },
    })
  }

  return (
    <>
      <PageHeader
        title="Danh mục phí"
        subtitle="Thiết lập các khoản thu, đơn giá và công thức áp dụng cho hóa đơn định kỳ."
        actions={
          canWrite ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditing(null)
                setDrawerOpen(true)
              }}
            >
              Thêm danh mục phí
            </Button>
          ) : null
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm mã hoặc tên phí"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            allowClear
            placeholder="Loại phí"
            style={{ width: 150 }}
            value={category}
            onChange={setCategory}
            options={Object.entries(feeCategoryLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 150 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang hoạt động', value: 'ACTIVE' },
              { label: 'Ngừng hoạt động', value: 'INACTIVE' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} khoản phí</span>
        </div>

        <DataTable<FeeType>
          columns={[
            { title: 'Mã phí', dataIndex: 'code', width: 130 },
            { title: 'Tên phí', dataIndex: 'name', width: 180 },
            { title: 'Loại phí', dataIndex: 'category', width: 120, render: (value) => feeCategoryLabels[value] ?? value },
            { title: 'Đơn vị', dataIndex: 'unit', width: 100 },
            { title: 'Cách tính', dataIndex: 'formula', width: 140, render: (value) => feeFormulaLabels[value] ?? value },
            { title: 'Đơn giá', dataIndex: 'unitPrice', width: 130, align: 'right', render: (value) => money(value) },
            { title: 'Bắt đầu', dataIndex: 'startDate', width: 110, render: (value) => date(value) },
            { title: 'Kết thúc', dataIndex: 'endDate', width: 110, render: (value) => date(value) },
            { title: 'Trạng thái', dataIndex: 'status', width: 125, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 130,
                    align: 'center' as const,
                    render: (_: unknown, record: FeeType) => (
                      <Space size={4}>
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined />}
                          onClick={() => {
                            setEditing(record)
                            setDrawerOpen(true)
                          }}
                        />
                        <Switch
                          size="small"
                          checked={record.status === 'ACTIVE'}
                          onChange={(checked) => toggle(record, checked)}
                        />
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
          data={filtered}
          loading={loading}
          emptyText="Chưa cấu hình khoản phí"
        />
        <div className="bm-note" style={{ marginTop: 12 }}>
          Lưu ý: khi thay đổi đơn giá, các hóa đơn đã phát hành không được tự động thay đổi theo. Hệ thống lưu đơn giá
          và mô tả tại thời điểm lập hóa đơn để bảo toàn lịch sử kế toán.
        </div>
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật ${editing.name}` : 'Thêm danh mục phí'}
        fields={fields}
        initialValues={
          editing
            ? { ...editing, unitPrice: Number(editing.unitPrice) }
            : { category: 'SERVICE', formula: 'FIXED', status: 'ACTIVE', startDate: new Date().toISOString().slice(0, 10) }
        }
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
        width={520}
      />
    </>
  )
}
