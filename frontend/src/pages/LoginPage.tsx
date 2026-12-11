import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Form, Input } from 'antd'
import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'

const demoAccounts = [
  { label: 'Quản trị viên', username: 'admin' },
  { label: 'Kế toán', username: 'ketoan' },
  { label: 'Cư dân', username: 'resident' },
]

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
          <span className="bm-brand-mark"><span style={{ fontSize: 20, lineHeight: 1 }}>◑</span></span>
          <div>
            <div className="bm-brand-name">Blue <span>Moon</span></div>
            <div className="bm-brand-sub">Apartment Management System</div>
          </div>
        </div>

        <div className="bm-login-form">
          <h1 className="bm-login-title">Đăng nhập hệ thống</h1>
          <p className="bm-login-desc">Quản lý và vận hành chung cư trên một nền tảng duy nhất.</p>

          {params.get('expired') ? (
            <Alert type="warning" showIcon style={{ marginBottom: 16 }} title="Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại." />
          ) : null}
          {error ? <Alert type="error" showIcon style={{ marginBottom: 16 }} title={error} /> : null}

          <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
            <Form.Item
              name="username"
              label="Tên đăng nhập hoặc email"
              rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập hoặc email' }]}
            >
              <Input size="large" prefix={<MailOutlined style={{ color: '#9AA1AE' }} />} placeholder="admin hoặc admin@bluemoon.vn" autoComplete="username" />
            </Form.Item>
            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
              style={{ marginBottom: 10 }}
            >
              <Input.Password size="large" prefix={<LockOutlined style={{ color: '#9AA1AE' }} />} placeholder="••••••" autoComplete="current-password" />
            </Form.Item>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 18 }}>
              <Link to="/forgot-password" style={{ fontSize: 11.5, fontWeight: 600 }}>Quên mật khẩu?</Link>
            </div>
            <Button type="primary" size="large" htmlType="submit" loading={loading} block>Đăng nhập</Button>
          </Form>

          <div className="bm-demo-accounts">
            <div className="bm-demo-accounts-head"><span>Tài khoản demo · mật khẩu chung 123456</span></div>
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
        <div className="bm-login-copy" style={{ marginTop: 'auto' }}>
          <h2>Vận hành thông minh. Cư dân hài lòng.</h2>
          <p>
            Blue Moon tập trung quản lý căn hộ, cư dân, hóa đơn, công tơ, phương tiện và bảo trì
            trong một hệ thống thống nhất — minh bạch, nhanh chóng và an toàn.
          </p>
          <div className="bm-login-stats">
            <div><strong>3</strong><span>Tòa nhà vận hành</span></div>
            <div><strong>28</strong><span>Bảng dữ liệu nghiệp vụ</span></div>
            <div><strong>24/7</strong><span>Hỗ trợ cư dân</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}
