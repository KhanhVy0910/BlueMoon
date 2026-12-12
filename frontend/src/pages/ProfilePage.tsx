import { useEffect, useState } from 'react'
import { App as AntApp, Button, Form, Input, Space } from 'antd'
import { PageHeader } from '../components/PageHeader'
import { Panel } from '../components/Panel'
import { GraphicsSettingsControl } from '../components/login/GraphicsSettingsControl'
import { useAuth } from '../context/AuthContext'
import { api, errorMessage } from '../lib/api'
import { roleLabels } from '../lib/format'

export function ProfilePage() {
  const { user, setUser } = useAuth()
  const { message } = AntApp.useApp()
  const [profileForm] = Form.useForm()
  const [passwordForm] = Form.useForm()
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    profileForm.setFieldsValue({
      fullName: user?.fullName,
      phone: user?.phone,
      email: user?.email,
    })
  }, [user, profileForm])

  const saveProfile = async (values: { fullName: string; phone?: string; email: string }) => {
    setSavingProfile(true)
    try {
      const response = await api.put('/auth/profile', values)
      setUser(response.data.user)
      message.success('Cập nhật hồ sơ thành công')
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSavingProfile(false)
    }
  }

  const changePassword = async (values: { oldPassword: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('Mật khẩu xác nhận không khớp')
      return
    }
    setSavingPassword(true)
    try {
      await api.post('/auth/change-password', { oldPassword: values.oldPassword, newPassword: values.newPassword })
      message.success('Đổi mật khẩu thành công')
      passwordForm.resetFields()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div>
      <PageHeader title="Hồ sơ cá nhân" subtitle={`${user?.username} · ${roleLabels[user?.role ?? ''] ?? user?.role}`} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <Panel title="Thông tin cá nhân">
          <Form form={profileForm} layout="vertical" onFinish={saveProfile} requiredMark={false}>
            <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Email hợp lệ' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="phone" label="Số điện thoại">
              <Input />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={savingProfile}>Lưu thông tin</Button>
          </Form>
        </Panel>
        <Panel title="Đổi mật khẩu">
          <Form form={passwordForm} layout="vertical" onFinish={changePassword} requiredMark={false}>
            <Form.Item name="oldPassword" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại' }]}>
              <Input.Password />
            </Form.Item>
            <Form.Item name="newPassword" label="Mật khẩu mới" rules={[{ required: true, min: 6, message: 'Tối thiểu 6 ký tự' }]}>
              <Input.Password />
            </Form.Item>
            <Form.Item name="confirmPassword" label="Nhập lại mật khẩu mới" rules={[{ required: true, message: 'Nhập lại mật khẩu' }]}>
              <Input.Password />
            </Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={savingPassword}>Đổi mật khẩu</Button>
            </Space>
          </Form>
        </Panel>
      </div>
      <div style={{ marginTop: 16 }}>
        <Panel
          title="Chế độ đồ họa & hiệu ứng (Thiết bị này)"
          subtitle="Lưu trên trình duyệt hiện tại cho màn hình chào và đăng nhập 3D — áp dụng ngay không cần tải lại trang"
        >
          <GraphicsSettingsControl variant="panel" />
        </Panel>
      </div>
    </div>
  )
}
