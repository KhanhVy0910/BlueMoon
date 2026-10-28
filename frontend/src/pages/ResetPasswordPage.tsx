import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Form, Input, Result, Typography } from 'antd'
import { api, errorMessage } from '../lib/api'

export function ResetPasswordPage() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const submit = async (values: { account: string; code: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await api.post('/auth/reset-password', {
        account: values.account,
        code: values.code,
        newPassword: values.newPassword,
      })
      setSuccess(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bm-auth-card">
      <div className="bm-auth-box">
        <div className="bm-login-brand" style={{ position: 'static', marginBottom: 24 }}>
          <span className="bm-brand-mark">
            <span style={{ fontSize: 20, lineHeight: 1 }}>◐</span>
          </span>
          <div>
            <div className="bm-brand-name">
              Blue <span>Moon</span>
            </div>
            <div className="bm-brand-sub">Apartment Management System</div>
          </div>
        </div>
        {success ? (
          <Result
            status="success"
            title="Đặt lại mật khẩu thành công"
            subTitle="Bạn có thể đăng nhập bằng mật khẩu mới."
            extra={
              <Button type="primary" onClick={() => navigate('/login')}>
                Đăng nhập ngay
              </Button>
            }
          />
        ) : (
          <>
            <Typography.Title level={3} style={{ marginTop: 0, fontSize: 22 }}>
              Đặt lại mật khẩu
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
              Nhập mã xác minh đã được gửi tới email đăng ký. Trong môi trường demo, mã xác minh là <strong>123456</strong>.
            </Typography.Paragraph>
            {error ? <Alert type="error" showIcon title={error} style={{ marginBottom: 14 }} /> : null}
            <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
              <Form.Item name="account" label="Tài khoản" rules={[{ required: true, message: 'Nhập email hoặc tên đăng nhập' }]}>
                <Input size="large" placeholder="admin@bluemoon.vn" />
              </Form.Item>
              <Form.Item name="code" label="Mã xác minh" rules={[{ required: true, message: 'Nhập mã xác minh' }]}>
                <Input size="large" placeholder="123456" maxLength={6} />
              </Form.Item>
              <Form.Item
                name="newPassword"
                label="Mật khẩu mới"
                rules={[
                  { required: true, message: 'Nhập mật khẩu mới' },
                  { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
                ]}
              >
                <Input.Password size="large" placeholder="Ít nhất 6 ký tự" />
              </Form.Item>
              <Form.Item name="confirmPassword" label="Nhập lại mật khẩu" rules={[{ required: true, message: 'Nhập lại mật khẩu' }]}>
                <Input.Password size="large" placeholder="••••••••" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block size="large">
                Cập nhật mật khẩu
              </Button>
            </Form>
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <Link to="/login" style={{ fontSize: 11.5 }}>
                Quay lại đăng nhập
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
