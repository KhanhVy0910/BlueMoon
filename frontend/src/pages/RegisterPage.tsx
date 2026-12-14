import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Col, Form, Input, Result, Row, Typography } from 'antd'
import {
  ArrowLeftOutlined,
  HomeOutlined,
  IdcardOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { HOME_BY_ROLE } from '../lib/access'
import { api, errorMessage } from '../lib/api'
import { markBypassIntroOnce } from '../lib/introFlow'

interface RegisterFormValues {
  fullName: string
  username: string
  email: string
  phone?: string
  idNumber?: string
  apartmentCode?: string
  password: string
  confirmPassword: string
}

export function RegisterPage() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [form] = Form.useForm<RegisterFormValues>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!authLoading && user) {
      navigate(HOME_BY_ROLE[user.role], { replace: true })
    }
  }, [authLoading, user, navigate])

  const submit = async (values: RegisterFormValues) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post<{ message: string }>('/auth/register', {
        fullName: values.fullName.trim(),
        username: values.username.trim(),
        email: values.email.trim(),
        phone: values.phone?.trim() || undefined,
        idNumber: values.idNumber?.trim() || undefined,
        apartmentCode: values.apartmentCode?.trim() || undefined,
        password: values.password,
      })
      setDoneMessage(
        res.data.message || 'Đăng ký thành công! Tài khoản của bạn đang chờ quản trị viên phê duyệt.',
      )
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bm-auth-card">
      <div className="bm-auth-box" style={{ maxWidth: 520 }}>
        <div
          className="bm-login-brand bm-clickable-brand"
          style={{ position: 'static', marginBottom: 20 }}
          onClick={() => navigate('/')}
          role="button"
          tabIndex={0}
          title="Trang chủ Blue Moon"
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/')}
        >
          <span className="bm-brand-mark">
            <span style={{ fontSize: 20, lineHeight: 1 }}>◐</span>
          </span>
          <div>
            <div className="bm-brand-name">Blue <span>Moon</span></div>
            <div className="bm-brand-sub">Apartment Management System</div>
          </div>
        </div>

        {doneMessage ? (
          <Result
            status="success"
            title="Đã gửi yêu cầu đăng ký"
            subTitle={doneMessage}
            extra={
              <Button
                type="primary"
                size="large"
                onClick={() => {
                  markBypassIntroOnce()
                  navigate('/login')
                }}
              >
                Quay lại trang đăng nhập
              </Button>
            }
          />
        ) : (
          <>
            <Typography.Title level={3} style={{ marginTop: 0, fontSize: 22 }}>
              Đăng ký tài khoản cư dân
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ fontSize: 12.5, marginBottom: 16 }}>
              Điền thông tin cá nhân để gửi yêu cầu. Quản trị viên sẽ đối chiếu hồ sơ và phê duyệt tài khoản của bạn.
            </Typography.Paragraph>

            {error ? <Alert type="error" showIcon style={{ marginBottom: 14 }} title={error} /> : null}

            <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
              <Form.Item
                name="fullName"
                label="Họ và tên"
                rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
              >
                <Input size="large" prefix={<UserOutlined style={{ color: '#9AA1AE' }} />} placeholder="Nguyễn Văn A" />
              </Form.Item>

              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="username"
                    label="Tên đăng nhập"
                    rules={[
                      { required: true, message: 'Nhập tên đăng nhập' },
                      { pattern: /^\S+$/, message: 'Không chứa khoảng trắng' },
                    ]}
                  >
                    <Input size="large" prefix={<UserOutlined style={{ color: '#9AA1AE' }} />} placeholder="nguyenvana" autoComplete="username" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="phone" label="Số điện thoại">
                    <Input size="large" prefix={<PhoneOutlined style={{ color: '#9AA1AE' }} />} placeholder="0901234567" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="email"
                label="Email"
                rules={[
                  { required: true, message: 'Vui lòng nhập email' },
                  { type: 'email', message: 'Email không hợp lệ' },
                ]}
              >
                <Input size="large" prefix={<MailOutlined style={{ color: '#9AA1AE' }} />} placeholder="nguyenvana@gmail.com" autoComplete="email" />
              </Form.Item>

              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item name="idNumber" label="Số CCCD / CMND">
                    <Input size="large" prefix={<IdcardOutlined style={{ color: '#9AA1AE' }} />} placeholder="001099000123" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="apartmentCode" label="Mã căn hộ">
                    <Input size="large" prefix={<HomeOutlined style={{ color: '#9AA1AE' }} />} placeholder="VD: A-101" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="password"
                    label="Mật khẩu"
                    rules={[
                      { required: true, message: 'Nhập mật khẩu' },
                      { min: 6, message: 'Tối thiểu 6 ký tự' },
                    ]}
                  >
                    <Input.Password size="large" prefix={<LockOutlined style={{ color: '#9AA1AE' }} />} placeholder="••••••" autoComplete="new-password" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="confirmPassword"
                    label="Nhập lại mật khẩu"
                    dependencies={['password']}
                    rules={[
                      { required: true, message: 'Xác nhận mật khẩu' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('password') === value) return Promise.resolve()
                          return Promise.reject(new Error('Mật khẩu không khớp'))
                        },
                      }),
                    ]}
                  >
                    <Input.Password size="large" prefix={<LockOutlined style={{ color: '#9AA1AE' }} />} placeholder="••••••" autoComplete="new-password" />
                  </Form.Item>
                </Col>
              </Row>

              <Button type="primary" size="large" htmlType="submit" loading={loading} block style={{ marginTop: 4 }}>
                Gửi yêu cầu đăng ký
              </Button>
            </Form>

            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <Link to="/login" onClick={markBypassIntroOnce} style={{ fontSize: 12.5 }}>
                <ArrowLeftOutlined /> Đã có tài khoản? Quay lại đăng nhập
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

