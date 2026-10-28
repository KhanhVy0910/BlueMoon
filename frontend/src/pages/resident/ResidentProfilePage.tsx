import { useEffect, useState } from 'react'
import { App as AntApp, Avatar, Button, Form, Input, Tag } from 'antd'
import { HomeOutlined, LockOutlined, SaveOutlined } from '@ant-design/icons'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { useAuth } from '../../context/AuthContext'
import { api, errorMessage } from '../../lib/api'
import { useFetch } from '../../lib/hooks'
import { date, fullNameInitials, relationshipLabels } from '../../lib/format'
import type { Resident, User } from '../../types'

interface ProfileResponse {
  resident: Resident
  account: User
}

export function ResidentProfilePage() {
  const { user, refreshUser } = useAuth()
  const { message } = AntApp.useApp()
  const { data, loading } = useFetch<ProfileResponse>('/resident/profile')
  const [profileForm] = Form.useForm()
  const [passwordForm] = Form.useForm()
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState(false)

  useEffect(() => {
    if (data?.resident) {
      profileForm.setFieldsValue({
        fullName: data.resident.fullName,
        phone: data.resident.phone,
        email: data.resident.email,
      })
    }
  }, [data, profileForm])

  const saveProfile = async () => {
    try {
      const values = await profileForm.validateFields()
      setSaving(true)
      await api.put('/resident/profile', values)
      await refreshUser()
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
      <PageHeader title="Hồ sơ cá nhân" subtitle="Cập nhật thông tin liên hệ và bảo mật tài khoản cư dân." />

      <div className="bm-grid bm-grid-2">
        <Panel title="Thông tin cư dân" subtitle="Thông tin liên hệ của bạn">
          <div className="bm-inline" style={{ marginBottom: 18 }}>
            <Avatar size={56} style={{ background: 'linear-gradient(145deg,#0F5964,#147886)', fontSize: 18, fontWeight: 700 }}>
              {fullNameInitials(data?.resident.fullName ?? user?.fullName)}
            </Avatar>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{data?.resident.fullName ?? user?.fullName}</div>
              <div className="bm-small bm-muted">
                {data?.resident.code} · Căn hộ {data?.resident.apartmentCode}
              </div>
              <Tag color="orange" style={{ marginTop: 4 }}>
                {relationshipLabels[data?.resident.relationship ?? ''] ?? 'Cư dân'}
              </Tag>
            </div>
          </div>

          <Form form={profileForm} layout="vertical" requiredMark>
            <Form.Item name="fullName" label="Họ tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="phone" label="Số điện thoại">
              <Input />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
              <Input />
            </Form.Item>
            <div className="bm-note" style={{ marginBottom: 12 }}>
              <HomeOutlined /> Căn hộ {data?.resident.apartmentCode} · Tòa {data?.resident.buildingCode} · Bắt đầu cư trú{' '}
              {date(data?.resident.startDate)}
              <br />
              Tài khoản: @{data?.account.username ?? user?.username}
            </div>
            <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={saveProfile}>
              Lưu thay đổi
            </Button>
          </Form>
        </Panel>

        <Panel title="Đổi mật khẩu" subtitle="Bảo vệ tài khoản cổng cư dân">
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
            Nếu quên mật khẩu, bạn có thể sử dụng chức năng Quên mật khẩu tại trang đăng nhập.
          </div>
        </Panel>
      </div>

      {loading ? <div className="bm-small bm-muted" style={{ marginTop: 8 }}>Đang tải hồ sơ...</div> : null}
    </>
  )
}
