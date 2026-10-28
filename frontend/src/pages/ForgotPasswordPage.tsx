import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Form, Input, Space, Typography } from 'antd'
import { ArrowLeftOutlined, MailOutlined } from '@ant-design/icons'
import { api, errorMessage } from '../lib/api'
import { useNavigate } from 'react-router-dom'

export function ForgotPasswordPage() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const submit = async (values: { account: string }) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.post('/auth/forgot-password', { account: values.account })
      setMessage(response.data.message)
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
        <Typography.Title level={3} style={{ marginTop: 0, fontSize: 22 }}>
          Khôi phục mật khẩu
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
          Nhập email hoặc tên đăng nhập. Hệ thống sẽ gửi hướng dẫn đặt lại mật khẩu nếu tài khoản tồn tại.
        </Typography.Paragraph>

        {message ? (
          <>
            <Alert type="success" showIcon title={message} style={{ marginBottom: 16 }} />
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16, fontSize: 12 }}
              title="Môi trường demo"
              description="Mã xác minh demo là 123456. Bạn có thể đặt lại mật khẩu ngay mà không cần email."
            />
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button type="primary" block onClick={() => navigate('/reset-password')}>
                Đặt lại mật khẩu
              </Button>
              <Link to="/login">
                <Button block type="text">
                  Quay lại đăng nhập
                </Button>
              </Link>
            </Space>
          </>
        ) : (
          <>
            {error ? <Alert type="error" showIcon title={error} style={{ marginBottom: 14 }} /> : null}
            <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
              <Form.Item
                name="account"
                label="Email hoặc tên đăng nhập"
                rules={[{ required: true, message: 'Vui lòng nhập email hoặc tên đăng nhập' }]}
              >
                <Input size="large" prefix={<MailOutlined />} placeholder="admin@bluemoon.vn" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block size="large">
                Gửi yêu cầu khôi phục
              </Button>
            </Form>
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <Link to="/login" style={{ fontSize: 11.5 }}>
                <ArrowLeftOutlined /> Quay lại đăng nhập
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
