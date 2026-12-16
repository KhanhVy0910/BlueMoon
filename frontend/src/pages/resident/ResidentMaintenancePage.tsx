import { useMemo, useState } from 'react'
import { App as AntApp, Button, Form, Input, Modal, Select, Space } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { DetailGrid, DetailLayer } from '../../components/DetailLayer'
import { StatusTag } from '../../components/StatusTag'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, maintenanceCategoryLabels } from '../../lib/format'
import type { Apartment, MaintenanceRequest } from '../../types'

export function ResidentMaintenancePage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<MaintenanceRequest[]>('/resident/maintenance')
  const { data: apartments } = useFetch<Apartment[]>('/resident/apartments')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState<MaintenanceRequest | null>(null)
  const [apartmentFilter, setApartmentFilter] = useState('ALL')
  const [form] = Form.useForm()

  const rows = useMemo(
    () =>
      (data ?? []).filter(
        (request) => apartmentFilter === 'ALL' || String(request.apartmentId) === apartmentFilter,
      ),
    [apartmentFilter, data],
  )

  const openCreate = () => {
    form.resetFields()
    setOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/resident/maintenance', values)
      message.success('Đã gửi yêu cầu')
      setOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Phản ánh và yêu cầu"
        subtitle="Gửi yêu cầu sửa chữa, bảo trì tới ban quản lý"
        actions={<Space><Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Gửi yêu cầu</Button></Space>}
      />
      {apartments && apartments.length > 1 ? (
        <div className="bm-toolbar">
          <Select
            style={{ width: 250 }}
            value={apartmentFilter}
            onChange={setApartmentFilter}
            options={[
              { label: `Tất cả căn hộ (${apartments.length})`, value: 'ALL' },
              ...apartments.map((apartment) => ({
                label: `${apartment.apartmentCode}${apartment.buildingCode ? ` · Tòa ${apartment.buildingCode}` : ''}${apartment.isLiving ? ' · Đang ở' : ''}`,
                value: String(apartment.id),
              })),
            ]}
          />
        </div>
      ) : null}
      <Panel noPadding>
        <DataTable<MaintenanceRequest>
          columns={[
            { title: 'Tiêu đề', dataIndex: 'title', key: 'title' },
            { title: 'Loại', dataIndex: 'category', key: 'category', render: (v: string) => maintenanceCategoryLabels[v] ?? v },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', key: 'apartmentCode' },
            { title: 'Vị trí', dataIndex: 'locationText', key: 'locationText' },
            { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (v: string) => <StatusTag status={v} /> },
            { title: 'Gửi lúc', dataIndex: 'createdAt', key: 'createdAt', render: (v: string) => dateTime(v) },
            { title: 'Kết quả', dataIndex: 'resolutionNote', key: 'resolutionNote' },
          ]}
          data={rows}
          loading={loading}
          onRow={(record) => ({
            style: { cursor: 'pointer' },
            onClick: (event) => {
              const target = event.target as HTMLElement
              if (target.closest('button, a, input')) return
              setDetail(record)
            },
          })}
        />
      </Panel>

      <Modal open={open} title="Gửi yêu cầu bảo trì" onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving} okText="Gửi" cancelText="Hủy">
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="category" label="Loại sự cố" rules={[{ required: true, message: 'Chọn loại sự cố' }]}>
            <Select options={[
              { label: 'Điện', value: 'ELECTRICAL' },
              { label: 'Nước', value: 'PLUMBING' },
              { label: 'Thang máy', value: 'ELEVATOR' },
              { label: 'Điều hòa', value: 'AIR_CONDITIONING' },
              { label: 'Kết cấu', value: 'STRUCTURE' },
              { label: 'Khác', value: 'OTHER' },
            ]} />
          </Form.Item>
          <Form.Item name="apartmentId" label="Căn hộ">
            <Select allowClear options={(apartments ?? []).map((a) => ({ label: a.apartmentCode, value: a.id }))} />
          </Form.Item>
          <Form.Item name="locationText" label="Vị trí" rules={[{ required: true, message: 'Nhập vị trí' }]}>
            <Input placeholder="Ví dụ: phòng ngủ 2" />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <DetailLayer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.title ?? ''}
        subtitle={detail?.apartmentCode ? `Căn hộ ${detail.apartmentCode}` : undefined}
        status={detail ? <StatusTag status={detail.status} /> : undefined}
        footer={
          <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button type="primary" onClick={() => setDetail(null)}>Đóng</Button>
          </Space>
        }
      >
        {detail ? (
          <DetailGrid
            items={[
              { label: 'Loại sự cố', value: maintenanceCategoryLabels[detail.category] ?? detail.category },
              { label: 'Căn hộ', value: detail.apartmentCode },
              { label: 'Vị trí', value: detail.locationText },
              { label: 'Gửi lúc', value: dateTime(detail.createdAt) },
              { label: 'Mô tả', value: detail.description },
              { label: 'Kết quả xử lý', value: detail.resolutionNote },
              { label: 'Hoàn thành lúc', value: detail.completedAt ? dateTime(detail.completedAt) : '—' },
            ]}
          />
        ) : null}
      </DetailLayer>
    </div>
  )
}
