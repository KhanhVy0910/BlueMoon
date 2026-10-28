import { useMemo, useState } from 'react'
import { App as AntApp, Button, DatePicker, Form, Input, Modal, Select, Space } from 'antd'
import { EditOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, money } from '../../lib/format'
import type { Apartment, RentalContract, Resident } from '../../types'

export function ContractsPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings } = useUi()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<RentalContract[]>('/contracts')
  const { data: apartments } = useFetch<Apartment[]>('/apartments')
  const { data: residents } = useFetch<Resident[]>('/residents')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<RentalContract | null>(null)
  const [ending, setEnding] = useState<RentalContract | null>(null)
  const [endDate, setEndDate] = useState(dayjs())
  const [endNote, setEndNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [endSaving, setEndSaving] = useState(false)

  const canWrite = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const fields: FieldDef[] = useMemo(
    () => [
      {
        name: 'apartmentId',
        label: 'Căn hộ',
        type: 'select',
        required: true,
        options: (apartments ?? [])
          .filter((item) => !buildingId || item.buildingId === buildingId)
          .map((item) => ({ label: `${item.code} · ${item.buildingCode}`, value: item.id })),
      },
      {
        name: 'residentId',
        label: 'Cư dân / người thuê',
        type: 'select',
        required: true,
        options: (residents ?? []).map((item) => ({
          label: `${item.fullName} · ${item.code}`,
          value: item.id,
        })),
      },
      { name: 'startDate', label: 'Ngày bắt đầu', type: 'date', required: true },
      { name: 'endDate', label: 'Ngày kết thúc', type: 'date' },
      { name: 'rentAmount', label: 'Tiền thuê / tháng (VND)', type: 'number', min: 0, step: 100000 },
      { name: 'deposit', label: 'Tiền đặt cọc (VND)', type: 'number', min: 0, step: 100000 },
      {
        name: 'status',
        label: 'Trạng thái',
        type: 'select',
        required: true,
        options: [
          { label: 'Đang hiệu lực', value: 'ACTIVE' },
          { label: 'Hết hạn', value: 'EXPIRED' },
          { label: 'Đã thanh lý', value: 'TERMINATED' },
        ],
      },
      { name: 'note', label: 'Ghi chú', type: 'textarea', fullWidth: true, rows: 3 },
    ],
    [apartments, residents, buildingId],
  )

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!buildingId || item.buildingId === buildingId) &&
          (!status || item.status === status) &&
          (!search ||
            item.apartmentCode?.toLowerCase().includes(search.toLowerCase()) ||
            item.residentName?.toLowerCase().includes(search.toLowerCase()) ||
            item.residentCode?.toLowerCase().includes(search.toLowerCase()) ||
            item.phone?.includes(search)),
      ),
    [data, buildingId, status, search],
  )

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/contracts/${editing.id}`, values)
        message.success('Cập nhật hợp đồng thuê thành công')
      } else {
        await api.post('/contracts', values)
        message.success('Tạo hợp đồng thuê thành công')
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

  const confirmEnd = async () => {
    if (!ending) return
    setEndSaving(true)
    try {
      await api.patch(`/contracts/${ending.id}/end`, {
        endDate: endDate.format('YYYY-MM-DD'),
        note: endNote || undefined,
      })
      message.success('Đã kết thúc hợp đồng thuê')
      setEnding(null)
      setEndNote('')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setEndSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Hợp đồng thuê"
        subtitle="Theo dõi thời hạn hợp đồng thuê, tiền thuê, tiền cọc và trạng thái hiệu lực của từng căn hộ."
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
              Thêm hợp đồng
            </Button>
          ) : null
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm căn hộ, người thuê hoặc số điện thoại"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            style={{ width: 168 }}
            value={buildingId ?? 'ALL'}
            onChange={(value) => setBuildingId(value === 'ALL' ? null : Number(value))}
            options={[
              { label: 'Tất cả tòa nhà', value: 'ALL' },
              ...buildings.map((item) => ({ label: `Tòa ${item.code}`, value: item.id })),
            ]}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 160 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang hiệu lực', value: 'ACTIVE' },
              { label: 'Hết hạn', value: 'EXPIRED' },
              { label: 'Đã thanh lý', value: 'TERMINATED' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} hợp đồng</span>
        </div>

        <DataTable<RentalContract>
          columns={[
            { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 100 },
            { title: 'Tòa', dataIndex: 'buildingCode', width: 70 },
            { title: 'Người thuê', dataIndex: 'residentName', width: 190 },
            { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
            { title: 'Bắt đầu', dataIndex: 'startDate', width: 110, render: (value) => date(value) },
            { title: 'Kết thúc', dataIndex: 'endDate', width: 110, render: (value) => date(value) },
            { title: 'Tiền thuê', dataIndex: 'rentAmount', width: 140, align: 'right', render: (value) => money(value) },
            { title: 'Đặt cọc', dataIndex: 'deposit', width: 130, align: 'right', render: (value) => money(value) },
            {
              title: 'Trạng thái',
              dataIndex: 'status',
              width: 135,
              render: (value) => <StatusTag status={value} />,
            },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 110,
                    align: 'center' as const,
                    render: (_: unknown, record: RentalContract) => (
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
                        {record.status === 'ACTIVE' ? (
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<StopOutlined />}
                            onClick={() => {
                              setEnding(record)
                              setEndDate(dayjs())
                              setEndNote('')
                            }}
                          />
                        ) : null}
                      </Space>
                    ),
                  },
                ]
              : []),
          ]}
          data={filtered}
          loading={loading}
          emptyText="Chưa có hợp đồng thuê nào"
        />
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật hợp đồng căn ${editing.apartmentCode}` : 'Thêm hợp đồng thuê'}
        fields={fields}
        initialValues={
          editing
            ? { ...editing, startDate: editing.startDate, endDate: editing.endDate ?? null }
            : { status: 'ACTIVE', rentAmount: 0, deposit: 0, startDate: dayjs().format('YYYY-MM-DD') }
        }
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
        width={620}
      />

      <Modal
        open={!!ending}
        title={ending ? `Kết thúc hợp đồng căn ${ending.apartmentCode}` : ''}
        okText="Xác nhận kết thúc"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
        confirmLoading={endSaving}
        onCancel={() => setEnding(null)}
        onOk={confirmEnd}
      >
        <Form layout="vertical">
          <Form.Item label="Ngày kết thúc" required>
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" value={endDate} onChange={(value) => value && setEndDate(value)} />
          </Form.Item>
          <Form.Item label="Lý do / ghi chú">
            <Input.TextArea rows={3} value={endNote} onChange={(event) => setEndNote(event.target.value)} placeholder="Ví dụ: hết hạn hợp đồng, chuyển đi..." />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
