import { useEffect, useState } from 'react'
import { App as AntApp, Avatar, Button, Form, Input, Tag } from 'antd'
import { LockOutlined, SaveOutlined, UserOutlined } from '@ant-design/icons'
import { PageHeader } from '../components/PageHeader'
import { Panel } from '../components/Panel'
import { useAuth } from '../context/AuthContext'
import { api, errorMessage } from '../lib/api'
import { dateTime, fullNameInitials, roleLabels } from '../lib/format'

export function ProfilePage() {
  const { user, setUser } = useAuth()
  const { message } = AntApp.useApp()
  const [profileForm] = Form.useForm()
  const [passwordForm] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState(false)

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
      })
    }
  }, [user, profileForm])

  const saveProfile = async () => {
    try {
      const values = await profileForm.validateFields()
      setSaving(true)
      const response = await api.put('/auth/profile', values)
      setUser(response.data.user)
      message.success('Cập nhật hồ sơ thành công')
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async () => {
    try {
      const values = await passwordForm.validateFields()
      if (values.newPassword !== values.confirmPassword) {
        message.error('Mật khẩu xác nhận không khớp')
        return
      }
      setChanging(true)
      await api.post('/auth/change-password', {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      })
      message.success('Đổi mật khẩu thành công')
      passwordForm.resetFields()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setChanging(false)
    }
  }

  return (
    <>
      <PageHeader title="Hồ sơ cá nhân" subtitle="Quản lý thông tin liên hệ và mật khẩu đăng nhập của bạn." />

      <div className="bm-grid bm-grid-2">
        <Panel title="Thông tin tài khoản" subtitle="Thông tin hiển thị trên hệ thống">
          <div className="bm-inline" style={{ marginBottom: 18 }}>
            <Avatar size={56} style={{ background: 'linear-gradient(145deg,#0F5964,#147886)', fontSize: 18, fontWeight: 700 }}>
              {fullNameInitials(user?.fullName)}
            </Avatar>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{user?.fullName}</div>
              <div className="bm-small bm-muted">@{user?.username}</div>
              <Tag color="orange" style={{ marginTop: 4 }}>
                {roleLabels[user?.role ?? ''] ?? user?.role}
              </Tag>
            </div>
          </div>

          <Form form={profileForm} layout="vertical" requiredMark>
            <Form.Item name="fullName" label="Họ tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
              <Input prefix={<UserOutlined />} />
            </Form.Item>
            <Form.Item name="phone" label="Số điện thoại">
              <Input />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
              <Input />
            </Form.Item>
            <div className="bm-small bm-muted" style={{ marginBottom: 12 }}>
              Bộ phận: {user?.department || '—'} · Đăng nhập gần nhất: {dateTime(user?.lastLoginAt)}
            </div>
            <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={saveProfile}>
              Lưu thay đổi
            </Button>
          </Form>
        </Panel>

        <Panel title="Đổi mật khẩu" subtitle="Nên sử dụng mật khẩu mạnh và không chia sẻ với người khác">
          <Form form={passwordForm} layout="vertical" requiredMark>
            <Form.Item name="oldPassword" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại' }]}>
              <Input.Password prefix={<LockOutlined />} />
            </Form.Item>
            <Form.Item
              name="newPassword"
              label="Mật khẩu mới"
              rules={[
                { required: true, message: 'Nhập mật khẩu mới' },
                { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
              ]}
            >
              <Input.Password prefix={<LockOutlined />} />
            </Form.Item>
            <Form.Item name="confirmPassword" label="Nhập lại mật khẩu mới" rules={[{ required: true, message: 'Nhập lại mật khẩu' }]}>
              <Input.Password prefix={<LockOutlined />} />
            </Form.Item>
            <Button type="primary" loading={changing} onClick={changePassword}>
              Cập nhật mật khẩu
            </Button>
          </Form>
          <div className="bm-note" style={{ marginTop: 16 }}>
            Mọi thao tác đổi mật khẩu đều được ghi nhật ký để đảm bảo an toàn tài khoản.
          </div>
        </Panel>
      </div>
    </>
  )
}
