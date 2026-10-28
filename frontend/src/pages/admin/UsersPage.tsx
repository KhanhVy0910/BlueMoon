import { useMemo, useState } from 'react'
import { App as AntApp, Avatar, Button, Input, Modal, Select, Space } from 'antd'
import { EditOutlined, KeyOutlined, LockOutlined, PlusOutlined, UnlockOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { DataTable } from '../../components/DataTable'
import { CrudDrawer, type FieldDef } from '../../components/CrudDrawer'
import { StatusTag } from '../../components/StatusTag'
import { useAuth } from '../../context/AuthContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { dateTime, fullNameInitials, roleLabels } from '../../lib/format'
import type { User } from '../../types'

export function UsersPage() {
  const { user: currentUser } = useAuth()
  const { message, modal } = AntApp.useApp()
  const { data, loading, reload } = useFetch<User[]>('/users')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<string | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [saving, setSaving] = useState(false)
  const [resetUser, setResetUser] = useState<User | null>(null)
  const [newPassword, setNewPassword] = useState('123456')
  const [resetting, setResetting] = useState(false)

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (item) =>
          (!role || item.role === role) &&
          (!status || item.status === status) &&
          (!search ||
            item.fullName.toLowerCase().includes(search.toLowerCase()) ||
            item.username.toLowerCase().includes(search.toLowerCase()) ||
            item.email.toLowerCase().includes(search.toLowerCase())),
      ),
    [data, role, status, search],
  )

  const fields: FieldDef[] = [
    { name: 'username', label: 'Tên đăng nhập', required: true, disabled: !!editing },
    { name: 'fullName', label: 'Họ tên', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'phone', label: 'Số điện thoại' },
    {
      name: 'role',
      label: 'Vai trò',
      type: 'select',
      required: true,
      options: Object.entries(roleLabels).map(([value, label]) => ({ value, label })),
    },
    { name: 'department', label: 'Bộ phận' },
    {
      name: 'password',
      label: editing ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu',
      type: 'password',
      required: !editing,
      placeholder: 'Ít nhất 6 ký tự',
    },
    {
      name: 'status',
      label: 'Trạng thái',
      type: 'select',
      required: true,
      options: [
        { label: 'Đang hoạt động', value: 'ACTIVE' },
        { label: 'Đã khóa', value: 'LOCKED' },
      ],
    },
  ]

  const save = async (values: Record<string, unknown>) => {
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/users/${editing.id}`, values)
        message.success('Cập nhật tài khoản thành công')
      } else {
        await api.post('/users', values)
        message.success('Tạo tài khoản thành công')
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

  const toggleStatus = (record: User) => {
    const next = record.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    modal.confirm({
      title: next === 'LOCKED' ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?',
      content:
        next === 'LOCKED'
          ? 'Người dùng sẽ không thể đăng nhập cho đến khi tài khoản được mở khóa.'
          : 'Người dùng sẽ có thể đăng nhập lại theo vai trò được phân quyền.',
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      okButtonProps: { danger: next === 'LOCKED' },
      onOk: async () => {
        try {
          await api.patch(`/users/${record.id}/status`, { status: next })
          message.success('Cập nhật trạng thái thành công')
          reload()
        } catch (error) {
          message.error(errorMessage(error))
        }
      },
    })
  }

  const resetPassword = async () => {
    if (!resetUser) return
    if (newPassword.length < 6) {
      message.warning('Mật khẩu phải có ít nhất 6 ký tự')
      return
    }
    setResetting(true)
    try {
      await api.patch(`/users/${resetUser.id}/reset-password`, { password: newPassword })
      message.success(`Đã đặt lại mật khẩu cho ${resetUser.username}: ${newPassword}`)
      setResetUser(null)
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setResetting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Tài khoản người dùng"
        subtitle="Quản lý tài khoản, vai trò và trạng thái truy cập hệ thống."
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditing(null)
              setDrawerOpen(true)
            }}
          >
            Tạo tài khoản
          </Button>
        }
      />

      <Panel>
        <div className="bm-toolbar">
          <Input.Search
            className="bm-toolbar-search"
            placeholder="Tìm họ tên, tên đăng nhập hoặc email"
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            allowClear
            placeholder="Vai trò"
            style={{ width: 180 }}
            value={role}
            onChange={setRole}
            options={Object.entries(roleLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 150 }}
            value={status}
            onChange={setStatus}
            options={[
              { label: 'Đang hoạt động', value: 'ACTIVE' },
              { label: 'Đã khóa', value: 'LOCKED' },
            ]}
          />
          <div className="bm-toolbar-spacer" />
          <span className="bm-small bm-muted">{filtered.length} tài khoản</span>
        </div>

        <DataTable<User>
          columns={[
            {
              title: 'Người dùng',
              dataIndex: 'fullName',
              width: 240,
              render: (value, record) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Avatar size={28} style={{ background: '#0F5964', fontSize: 10, fontWeight: 700 }}>
                    {fullNameInitials(value)}
                  </Avatar>
                  <div>
                    <div style={{ fontWeight: 600 }}>{value}</div>
                    <div className="bm-small bm-muted">@{record.username}</div>
                  </div>
                </div>
              ),
            },
            { title: 'Email', dataIndex: 'email', width: 210 },
            {
              title: 'Vai trò',
              dataIndex: 'role',
              width: 160,
              render: (value) => <span>{roleLabels[value] ?? value}</span>,
            },
            { title: 'Bộ phận', dataIndex: 'department', width: 180 },
            { title: 'Ngày tạo', dataIndex: 'createdAt', width: 150, render: (value) => dateTime(value) },
            { title: 'Đăng nhập gần nhất', dataIndex: 'lastLoginAt', width: 160, render: (value) => dateTime(value) },
            { title: 'Trạng thái', dataIndex: 'status', width: 125, render: (value) => <StatusTag status={value} /> },
            {
              title: 'Thao tác',
              key: 'actions',
              width: 140,
              align: 'center',
              render: (_: unknown, record: User) => (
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
                  <Button
                    type="text"
                    size="small"
                    icon={<KeyOutlined />}
                    onClick={() => {
                      setResetUser(record)
                      setNewPassword('123456')
                    }}
                  />
                  {record.id !== currentUser?.id ? (
                    <Button
                      type="text"
                      size="small"
                      danger={record.status === 'ACTIVE'}
                      icon={record.status === 'ACTIVE' ? <LockOutlined /> : <UnlockOutlined />}
                      onClick={() => toggleStatus(record)}
                    />
                  ) : null}
                </Space>
              ),
            },
          ]}
          data={filtered}
          loading={loading}
          emptyText="Chưa có tài khoản"
        />
        <div className="bm-note warning" style={{ marginTop: 12 }}>
          Không thể khóa tài khoản đang đăng nhập. Mọi thao tác tạo, khóa, mở khóa và đổi quyền đều được ghi nhật ký.
        </div>
      </Panel>

      <CrudDrawer
        open={drawerOpen}
        title={editing ? `Cập nhật tài khoản ${editing.username}` : 'Tạo tài khoản'}
        fields={fields}
        initialValues={editing ? { ...editing, password: '' } : { role: 'MANAGER', status: 'ACTIVE' }}
        onClose={() => {
          setDrawerOpen(false)
          setEditing(null)
        }}
        onSubmit={save}
        loading={saving}
        width={540}
      />

      <Modal
        open={!!resetUser}
        title="Đặt lại mật khẩu"
        okText="Đặt lại"
        cancelText="Hủy"
        onCancel={() => setResetUser(null)}
        onOk={resetPassword}
        confirmLoading={resetting}
      >
        <div className="bm-stack">
          <div className="bm-note">
            Tài khoản <strong>{resetUser?.username}</strong> sẽ nhận mật khẩu mới. Người dùng cần đổi mật khẩu sau khi
            đăng nhập.
          </div>
          <div>
            <div className="bm-small bm-muted" style={{ marginBottom: 4 }}>
              Mật khẩu mới
            </div>
            <Input.Password value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          </div>
        </div>
      </Modal>
    </>
  )
}
