import { useState } from 'react'
import { App as AntApp, Button, Form, Input, Modal, Select, Space, Tag } from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { useFetch } from '../../lib/hooks'
import { api, errorMessage } from '../../lib/api'
import { dateTime, roleLabels } from '../../lib/format'
import type { RoleInfo, User } from '../../types'

export function UsersPage() {
  const { message } = AntApp.useApp()
  const { data, loading, reload } = useFetch<User[]>('/users')
  const { data: roles } = useFetch<RoleInfo[]>('/roles')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [saving, setSaving] = useState(false)
  const [resetTarget, setResetTarget] = useState<User | null>(null)
  const [newPassword, setNewPassword] = useState('123456')
  const [form] = Form.useForm()

  const roleOptions = (roles ?? []).map((r) => ({ label: roleLabels[r.code] ?? r.name, value: r.code }))

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setOpen(true)
  }

  const openEdit = (record: User) => {
    setEditing(record)
    form.setFieldsValue({
      username: record.username, fullName: record.fullName, email: record.email,
      phone: record.phone, role: record.role,
    })
    setOpen(true)
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      if (editing) {
        await api.put(`/users/${editing.id}`, values)
        message.success('Cập nhật tài khoản thành công')
      } else {
        await api.post('/users', values)
        message.success('Tạo tài khoản thành công')
      }
      setOpen(false)
      reload()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const toggleLock = async (record: User) => {
    try {
      await api.patch(`/users/${record.id}/lock`, { locked: !record.isLocked })
      message.success('Đã cập nhật trạng thái tài khoản')
      reload()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const submitReset = async () => {
    if (!resetTarget) return
    try {
      await api.patch(`/users/${resetTarget.id}/reset-password`, { password: newPassword })
      message.success('Đã đặt lại mật khẩu')
      setResetTarget(null)
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  return (
    <div>
      <PageHeader
        title="Tài khoản"
        subtitle="Quản lý tài khoản đăng nhập hệ thống"
        actions={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={reload}>Làm mới</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm tài khoản</Button>
          </Space>
        }
      />
      <Panel noPadding>
        <DataTable<User>
          columns={[
            { title: 'Tên đăng nhập', dataIndex: 'username', key: 'username' },
            { title: 'Họ tên', dataIndex: 'fullName', key: 'fullName' },
            { title: 'Email', dataIndex: 'email', key: 'email' },
            { title: 'Vai trò', dataIndex: 'role', key: 'role', render: (v: string) => roleLabels[v] ?? v },
            { title: 'Đăng nhập cuối', dataIndex: 'lastLoginAt', key: 'lastLoginAt', render: (v: string) => dateTime(v) },
            { title: 'Trạng thái', dataIndex: 'isLocked', key: 'isLocked', render: (v: boolean) => <Tag color={v ? 'error' : 'success'}>{v ? 'Đã khóa' : 'Hoạt động'}</Tag> },
            {
              title: '', key: 'actions', width: 220,
              render: (_: unknown, record: User) => (
                <Space size={4}>
                  <Button size="small" type="link" onClick={() => openEdit(record)}>Sửa</Button>
                  <Button size="small" type="link" onClick={() => { setResetTarget(record); setNewPassword('123456') }}>Đặt lại MK</Button>
                  <Button size="small" type="link" danger={!record.isLocked} onClick={() => toggleLock(record)}>
                    {record.isLocked ? 'Mở khóa' : 'Khóa'}
                  </Button>
                </Space>
              ),
            },
          ]}
          data={data ?? []}
          loading={loading}
        />
      </Panel>

      <Modal open={open} title={editing ? 'Sửa tài khoản' : 'Thêm tài khoản'} onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving} okText="Lưu" cancelText="Hủy">
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, message: 'Nhập tên đăng nhập' }]}>
            <Input disabled={!!editing} />
          </Form.Item>
          <Form.Item name="fullName" label="Họ tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Email hợp lệ' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Điện thoại">
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Vai trò" rules={[{ required: true, message: 'Chọn vai trò' }]}>
            <Select options={roleOptions} />
          </Form.Item>
          <Form.Item name="password" label={editing ? 'Mật khẩu mới (để trống giữ nguyên)' : 'Mật khẩu (mặc định 123456)'}>
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={!!resetTarget} title={`Đặt lại mật khẩu · ${resetTarget?.username ?? ''}`} onCancel={() => setResetTarget(null)} onOk={submitReset} okText="Đặt lại" cancelText="Hủy">
        <Input.Password value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </Modal>
    </div>
  )
}
