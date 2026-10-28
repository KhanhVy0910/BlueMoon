import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Form, Input } from 'antd'
import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'

const demoAccounts = [
  { label: 'Quản trị viên', username: 'admin' },
  { label: 'Ban quản lý', username: 'manager' },
  { label: 'Kế toán', username: 'ketoan' },
  { label: 'Kỹ thuật', username: 'kythuat' },
  { label: 'Bảo vệ', username: 'baove' },
  { label: 'Cư dân', username: 'resident' },
]

function Skyline() {
  const windows = Array.from({ length: 120 }, (_, i) => i)
  return (
    <svg className="bm-login-skyline" viewBox="0 0 800 520" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="city" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B3B45" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#082E36" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F46B35" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#F46B35" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="0" y="330" width="800" height="190" fill="url(#city)" />
      <rect x="42" y="190" width="120" height="260" rx="3" fill="#0A3D48" opacity="0.9" />
      <rect x="176" y="130" width="150" height="320" rx="3" fill="#0D4A55" opacity="0.95" />
      <rect x="340" y="238" width="100" height="212" rx="3" fill="#0A3A43" opacity="0.9" />
      <rect x="454" y="170" width="170" height="280" rx="3" fill="#0C4650" opacity="0.95" />
      <rect x="638" y="215" width="120" height="235" rx="3" fill="#0A3D48" opacity="0.9" />
      <rect x="358" y="206" width="64" height="6" fill="#F46B35" opacity="0.9" />
      <rect x="470" y="142" width="138" height="5" fill="#F46B35" opacity="0.65" />
      <rect x="0" y="430" width="800" height="90" fill="#06252C" opacity="0.85" />
      {windows.map((i) => {
        const col = i % 15
        const row = Math.floor(i / 15)
        return (
          <rect
            key={i}
            x={58 + col * 48 + (row % 2) * 5}
            y={215 + row * 27}
            width="5"
            height="8"
            fill={i % 7 === 0 ? '#F6A77F' : '#F8D8C8'}
            opacity={i % 7 === 0 ? 0.9 : 0.42}
          />
        )
      })}
      <circle cx="690" cy="86" r="42" fill="url(#glow)" />
      <circle cx="690" cy="86" r="24" fill="#F9B08C" opacity="0.9" />
      <circle cx="701" cy="78" r="20" fill="#0F5964" opacity="0.9" />
    </svg>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (values: { username: string; password: string }) => {
    setLoading(true)
    setError(null)
    try {
      const result = await login(values.username.trim(), values.password)
      navigate(result.redirect, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bm-login">
      <div className="bm-login-left">
        <div className="bm-login-brand">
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

        <div className="bm-login-form">
          <h1 className="bm-login-title">Đăng nhập hệ thống</h1>
          <p className="bm-login-desc">Quản lý và vận hành chung cư trên một nền tảng duy nhất.</p>

          {params.get('expired') ? (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
              title="Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại."
            />
          ) : null}
          {error ? <Alert type="error" showIcon style={{ marginBottom: 16 }} title={error} /> : null}

          <Form form={form} layout="vertical" requiredMark={false} onFinish={submit} initialValues={{ username: '', password: '' }}>
            <Form.Item
              name="username"
              label="Tên đăng nhập hoặc email"
              rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập hoặc email' }]}
            >
              <Input
                size="large"
                prefix={<MailOutlined style={{ color: '#9AA1AE' }} />}
                placeholder="admin hoặc admin@bluemoon.vn"
                autoComplete="username"
              />
            </Form.Item>
            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
              style={{ marginBottom: 10 }}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined style={{ color: '#9AA1AE' }} />}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </Form.Item>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 18 }}>
              <Link to="/forgot-password" style={{ fontSize: 11.5, fontWeight: 600 }}>
                Quên mật khẩu?
              </Link>
            </div>
            <Button type="primary" size="large" htmlType="submit" loading={loading} block>
              Đăng nhập
            </Button>
          </Form>

          <div className="bm-demo-accounts">
            <div className="bm-demo-accounts-head">
              <span>Tài khoản demo · mật khẩu chung 123456</span>
            </div>
            <div className="bm-demo-chips">
              {demoAccounts.map((account) => (
                <button
                  type="button"
                  key={account.username}
                  className="bm-demo-chip"
                  onClick={() => form.setFieldsValue({ username: account.username, password: '123456' })}
                >
                  {account.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bm-login-right">
        <Skyline />
        <div className="bm-login-copy">
          <h2>Vận hành thông minh. Cư dân hài lòng.</h2>
          <p>
            Blue Moon tập trung quản lý căn hộ, cư dân, hóa đơn, phản ánh và vận hành tòa nhà trong một hệ thống
            thống nhất — minh bạch, nhanh chóng và an toàn.
          </p>
          <div className="bm-login-stats">
            <div>
              <strong>360</strong>
              <span>Căn hộ được quản lý</span>
            </div>
            <div>
              <strong>3</strong>
              <span>Tòa nhà vận hành</span>
            </div>
            <div>
              <strong>24/7</strong>
              <span>Hỗ trợ cư dân</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
