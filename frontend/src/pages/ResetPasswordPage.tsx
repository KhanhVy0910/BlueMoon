import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Form, Input, Result, Typography } from 'antd'
import { api, errorMessage } from '../lib/api'
import { markBypassIntroOnce } from '../lib/introFlow'
import { BrandLogoIcon } from '../components/BrandIcons'

export function ResetPasswordPage() {
  const [form] = Form.useForm()
  const [params] = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const submit = async (values: { token: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await api.post('/auth/reset-password', { token: values.token, newPassword: values.newPassword })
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
        <div
          className="bm-login-brand bm-clickable-brand"
          style={{ position: 'static', marginBottom: 24 }}
          onClick={() => navigate('/')}
          role="button"
          tabIndex={0}
          title="Trang chủ Blue Moon"
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/')}
        >
          <span className="bm-brand-mark">
            <BrandLogoIcon size={24} />
          </span>
          <div>
            <div className="bm-brand-name">Blue <span>Moon</span></div>
            <div className="bm-brand-sub">Apartment Management System</div>
          </div>
        </div>
        {success ? (
          <Result
            status="success"
            title="Đặt lại mật khẩu thành công"
            subTitle="Bạn có thể đăng nhập bằng mật khẩu mới."
            extra={
              <Button
                type="primary"
                onClick={() => {
                  markBypassIntroOnce()
                  navigate('/login')
                }}
              >
                Đăng nhập ngay
              </Button>
            }
          />
        ) : (
          <>
            <Typography.Title level={3} style={{ marginTop: 0, fontSize: 22 }}>Đặt lại mật khẩu</Typography.Title>
            <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
              Nhập mã khôi phục đã nhận được và mật khẩu mới.
            </Typography.Paragraph>
            {error ? <Alert type="error" showIcon title={error} style={{ marginBottom: 14 }} /> : null}
            <Form
              form={form}
              layout="vertical"
              onFinish={submit}
              requiredMark={false}
              initialValues={{ token: params.get('token') ?? '' }}
            >
              <Form.Item name="token" label="Mã khôi phục" rules={[{ required: true, message: 'Nhập mã khôi phục' }]}>
                <Input size="large" placeholder="Mã khôi phục" />
              </Form.Item>
              <Form.Item
                name="newPassword"
                label="Mật khẩu mới"
                rules={[{ required: true, message: 'Nhập mật khẩu mới' }, { min: 6, message: 'Tối thiểu 6 ký tự' }]}
              >
                <Input.Password size="large" placeholder="Tối thiểu 6 ký tự" />
              </Form.Item>
              <Form.Item name="confirmPassword" label="Nhập lại mật khẩu" rules={[{ required: true, message: 'Nhập lại mật khẩu' }]}>
                <Input.Password size="large" placeholder="Nhập lại mật khẩu" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block size="large">Cập nhật mật khẩu</Button>
            </Form>
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <Link to="/login" onClick={markBypassIntroOnce} style={{ fontSize: 11.5 }}>
                Quay lại đăng nhập
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
