import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  App as AntApp,
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tag,
} from 'antd'
import { DownloadOutlined, LoginOutlined, LogoutOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { useUi } from '../../context/UiContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, exportCsv } from '../../lib/format'
import type { Apartment, Visitor } from '../../types'

export function VisitorsPage() {
  const { user } = useAuth()
  const { buildingId, setBuildingId, buildings } = useUi()
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<Visitor[]>('/visitors')
  const { data: apartments } = useFetch<Apartment[]>('/apartments')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [date, setDate] = useState<Dayjs | null>(null)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const [params, setParams] = useSearchParams()
  const canWrite = user && ['ADMIN', 'MANAGER', 'SECURITY'].includes(user.role)

  useEffect(() => {
    if (params.get('action') === 'register' && canWrite) {
      form.resetFields()
      form.setFieldsValue({ expectedAt: dayjs().add(1, 'hour') })
      setOpen(true)
      const next = new URLSearchParams(params)
      next.delete('action')
      setParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, canWrite])

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!buildingId ||
            (apartments ?? []).some(
              (apartment) => apartment.id === item.apartmentId && apartment.buildingId === buildingId,
            )) &&
          (!status || item.status === status) &&
          (!date || dayjs(item.expectedAt).isSame(date, 'day')) &&
          (!search ||
            item.visitorName.toLowerCase().includes(search.toLowerCase()) ||
            item.registrantName?.toLowerCase().includes(search.toLowerCase()) ||
            item.apartmentCode?.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, buildingId, apartments, status, date, search],
  )

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await api.post('/visitors', {
        ...values,
        expectedAt: values.expectedAt.format('YYYY-MM-DDTHH:mm:ss'),
      })
      message.success('Đăng ký khách thành công')
      setOpen(false)
      form.resetFields()
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const action = async (record: Visitor, path: string, success: string) => {
    try {
      await api.patch(`/visitors/${record.id}/${path}`)
      message.success(success)
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const exportData = () => {
    exportCsv(
      'lich-su-khach-ra-vao.csv',
      filtered.map((item) => ({ ...item })),
      [
        { key: 'visitorName', label: 'Tên khách' },
        { key: 'apartmentCode', label: 'Căn hộ' },
        { key: 'buildingCode', label: 'Tòa nhà' },
        { key: 'registrantName', label: 'Người đăng ký' },
        { key: 'expectedAt', label: 'Thời gian dự kiến' },
        { key: 'checkedInAt', label: 'Thời gian vào' },
        { key: 'checkedOutAt', label: 'Thời gian ra' },
        { key: 'confirmedBy', label: 'Nhân viên xác nhận' },
        { key: 'status', label: 'Trạng thái' },
      ],
    )
  }

  return (
    <>
      <PageHeader
        title="Khách ra vào"
        subtitle="Kiểm soát lượt khách đến chung cư, xác nhận vào ra và theo dõi khách chưa rời đi."
        actions={
          <>
            {canWrite ? (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  form.resetFields()
                  form.setFieldsValue({ expectedAt: dayjs().add(1, 'hour') })
                  setOpen(true)
                }}
              >
                Ghi nhận khách
              </Button>
            ) : null}
            <Button icon={<DownloadOutlined />} onClick={exportData}>
              Xuất dữ liệu
            </Button>
          </>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm tên khách, căn hộ hoặc người đăng ký"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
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
          <DatePicker value={date} onChange={(value) => setDate(value)} format="DD/MM/YYYY" placeholder="Lọc theo ngày" />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 150 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đã đăng ký', value: 'REGISTERED' },
              { label: 'Đang ở trong', value: 'CHECKED_IN' },
              { label: 'Đã rời đi', value: 'CHECKED_OUT' },
              { label: 'Hết hạn', value: 'EXPIRED' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} lượt khách</span>
        </div>

        <DataTable<Visitor>
          columns={[
            { title: 'Mã xác nhận', dataIndex: 'confirmationCode', width: 130, render: (value) => <span className="bm-link">{value}</span> },
            { title: 'Tên khách', dataIndex: 'visitorName', width: 170 },
            { title: 'Căn hộ', dataIndex: 'apartmentCode', width: 90 },
            { title: 'Tòa', dataIndex: 'buildingCode', width: 70 },
            { title: 'Người đăng ký', dataIndex: 'registrantName', width: 170 },
            { title: 'Dự kiến', dataIndex: 'expectedAt', width: 150, render: (value) => dateTime(value) },
            { title: 'Giờ vào', dataIndex: 'checkedInAt', width: 150, render: (value) => dateTime(value) },
            { title: 'Giờ ra', dataIndex: 'checkedOutAt', width: 150, render: (value) => dateTime(value) },
            { title: 'Nhân viên xác nhận', dataIndex: 'confirmedBy', width: 160 },
            { title: 'Trạng thái', dataIndex: 'status', width: 135, render: (value) => <StatusTag status={value} /> },
            ...(canWrite
              ? [
                  {
                    title: 'Thao tác',
                    key: 'actions',
                    width: 130,
                    align: 'center' as const,
                    render: (_: unknown, record: Visitor) => (
                      <Space size={2}>
                        {record.status === 'REGISTERED' ? (
                          <Button
                            type="text"
                            size="small"
                            icon={<LoginOutlined />}
                            onClick={() => action(record, 'check-in', 'Đã xác nhận khách vào')}
                          />
                        ) : null}
                        {record.status === 'CHECKED_IN' ? (
                          <Button
                            type="text"
                            size="small"
                            icon={<LogoutOutlined />}
                            onClick={() => action(record, 'check-out', 'Đã xác nhận khách ra')}
                          />
                        ) : null}
                        {(record.status === 'REGISTERED' || record.status === 'EXPIRED') ? (
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<StopOutlined />}
                            onClick={() => action(record, 'expire', 'Đã đánh dấu hết hạn')}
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
          emptyText="Chưa có lượt khách"
        />
        <div className="bm-note warning" style={{ marginTop: 12 }}>
          Mã QR/ mã xác nhận chỉ có hiệu lực trong thời gian đăng ký. Việc cho khách vào vẫn phụ thuộc quy trình xác
          minh của bảo vệ và không được tự động bỏ qua.
        </div>
      </Panel>

      <Modal
        open={open}
        title="Ghi nhận khách đến"
        width={520}
        okText="Đăng ký"
        cancelText="Hủy"
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={saving}
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="visitorName" label="Tên khách" rules={[{ required: true, message: 'Nhập tên khách' }]}>
            <Input placeholder="Nguyễn Văn A" />
          </Form.Item>
          <Form.Item name="apartmentId" label="Căn hộ đến thăm" rules={[{ required: true, message: 'Chọn căn hộ' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={(apartments ?? []).map((item) => ({ label: `${item.code} · ${item.buildingCode}`, value: item.id }))}
            />
          </Form.Item>
          <Form.Item name="registrantName" label="Người đăng ký">
            <Input placeholder="Tên cư dân đăng ký" />
          </Form.Item>
          <Form.Item name="expectedAt" label="Thời gian dự kiến" rules={[{ required: true, message: 'Chọn thời gian' }]}>
            <DatePicker showTime style={{ width: '100%' }} format="DD/MM/YYYY HH:mm" />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} placeholder="Mục đích thăm, số người đi cùng..." />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
