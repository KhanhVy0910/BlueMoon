import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Cascader, Col, Form, Input, Result, Row } from 'antd'
import {
  ArrowLeftOutlined,
  CloseOutlined,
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
import { BrandLogoIcon } from '../components/BrandIcons'
import { useEntryScene } from '../components/login/EntrySceneLayout'

interface RegisterApartmentOption {
  id: number
  apartmentCode: string
}

interface RegisterFloorOption {
  id: number
  floorNumber: number
  apartments: RegisterApartmentOption[]
}

interface RegisterBuildingOption {
  id: number
  code: string
  name: string
  floors: RegisterFloorOption[]
}

interface RegisterFormValues {
  fullName: string
  username: string
  email: string
  phone?: string
  idNumber?: string
  apartmentPath?: string[]
  password: string
  confirmPassword: string
}

export function RegisterPage() {
  const { user, loading: authLoading } = useAuth()
  const { setSceneMode } = useEntryScene()
  const navigate = useNavigate()
  const [form] = Form.useForm<RegisterFormValues>()

  const [buildings, setBuildings] = useState<RegisterBuildingOption[]>([])
  const [optionsLoading, setOptionsLoading] = useState(true)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)

  useEffect(() => {
    setSceneMode('background')
  }, [setSceneMode])

  useEffect(() => {
    if (!authLoading && user) {
      navigate(HOME_BY_ROLE[user.role], { replace: true })
    }
  }, [authLoading, user, navigate])

  useEffect(() => {
    let active = true
    setOptionsLoading(true)
    api
      .get<{ buildings: RegisterBuildingOption[] }>('/auth/register-options')
      .then((res) => {
        if (active) setBuildings(res.data.buildings ?? [])
      })
      .catch(() => {
        if (active) setBuildings([])
      })
      .finally(() => {
        if (active) setOptionsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const apartmentOptions = useMemo(
    () =>
      buildings.map((b) => ({
        value: String(b.id),
        label: b.name ? `${b.code} - ${b.name}` : b.code,
        children: b.floors.map((f) => ({
          value: String(f.id),
          label: `Tầng ${f.floorNumber}`,
          children: f.apartments.map((a) => ({
            value: a.apartmentCode,
            label: a.apartmentCode,
          })),
        })),
      })),
    [buildings],
  )

  const handleBackToLogin = useCallback(() => {
    markBypassIntroOnce()
    navigate('/login')
  }, [navigate])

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
        apartmentCode: values.apartmentPath?.at(-1),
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
    <div className="bm-login-overlay bm-register-overlay" role="dialog" aria-modal="true" aria-labelledby="bm-register-heading">
        <div className="bm-login-modal bm-register-modal">
          <button
            type="button"
            className="bm-login-close"
            onClick={handleBackToLogin}
            aria-label="Quay lại màn hình đăng nhập"
            title="Quay lại đăng nhập"
          >
            <CloseOutlined />
          </button>

          <div
            className="bm-login-modal-brand bm-clickable-brand"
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
              <div className="bm-login-modal-brand-name">
                Blue <span>Moon</span>
              </div>
              <div className="bm-login-modal-brand-sub">Apartment Management System</div>
            </div>
          </div>

          {doneMessage ? (
            <Result
              status="success"
              title="Đã gửi yêu cầu đăng ký"
              subTitle={doneMessage}
              extra={
                <Button type="primary" size="large" onClick={handleBackToLogin}>
                  Quay lại trang đăng nhập
                </Button>
              }
            />
          ) : (
            <>
              <h1 id="bm-register-heading" className="bm-login-modal-title">
                Đăng ký tài khoản cư dân
              </h1>
              <p className="bm-login-modal-desc">
                Điền thông tin và chọn căn hộ của bạn.
              </p>

              {error ? <Alert type="error" showIcon style={{ marginBottom: 14 }} title={error} /> : null}

              <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
                <Row gutter={12}>
                  <Col xs={12} sm={12}>
                    <Form.Item
                      name="fullName"
                      label="Họ và tên"
                      rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                    >
                      <Input size="large" prefix={<UserOutlined style={{ color: 'var(--bm-muted)' }} />} placeholder="Nguyễn Văn A" />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={12}>
                    <Form.Item
                      name="username"
                      label="Tên đăng nhập"
                      rules={[
                        { required: true, message: 'Nhập tên đăng nhập' },
                        { pattern: /^\S+$/, message: 'Không chứa khoảng trắng' },
                      ]}
                    >
                      <Input size="large" prefix={<UserOutlined style={{ color: 'var(--bm-muted)' }} />} placeholder="nguyenvana" autoComplete="username" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={12}>
                  <Col xs={12} sm={12}>
                    <Form.Item
                      name="email"
                      label="Email"
                      rules={[
                        { required: true, message: 'Vui lòng nhập email' },
                        { type: 'email', message: 'Email không hợp lệ' },
                      ]}
                    >
                      <Input size="large" prefix={<MailOutlined style={{ color: 'var(--bm-muted)' }} />} placeholder="nguyenvana@gmail.com" autoComplete="email" />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={12}>
                    <Form.Item name="phone" label="Số điện thoại">
                      <Input size="large" prefix={<PhoneOutlined style={{ color: 'var(--bm-muted)' }} />} placeholder="0901234567" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={12}>
                  <Col xs={12} sm={12}>
                    <Form.Item name="idNumber" label="Số CCCD / CMND">
                      <Input size="large" prefix={<IdcardOutlined style={{ color: 'var(--bm-muted)' }} />} placeholder="001099000123" />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={12}>
                    <Form.Item name="apartmentPath" label="Căn hộ">
                      <Cascader
                        size="large"
                        allowClear
                        showSearch
                        expandTrigger="click"
                        loading={optionsLoading}
                        placeholder="Chọn căn hộ"
                        options={apartmentOptions}
                        displayRender={(labels) => labels[labels.length - 1]}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={12}>
                  <Col xs={12} sm={12}>
                    <Form.Item
                      name="password"
                      label="Mật khẩu"
                      rules={[
                        { required: true, message: 'Nhập mật khẩu' },
                        { min: 6, message: 'Tối thiểu 6 ký tự' },
                      ]}
                    >
                      <Input.Password size="large" prefix={<LockOutlined style={{ color: 'var(--bm-muted)' }} />} placeholder="••••••••" autoComplete="new-password" />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={12}>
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
                      <Input.Password size="large" prefix={<LockOutlined style={{ color: 'var(--bm-muted)' }} />} placeholder="••••••••" autoComplete="new-password" />
                    </Form.Item>
                  </Col>
                </Row>

                <Button type="primary" size="large" htmlType="submit" loading={loading} block style={{ marginTop: 2 }}>
                  Gửi yêu cầu đăng ký
                </Button>
              </Form>

              <div style={{ textAlign: 'center', marginTop: 12, fontSize: 12.5, color: 'rgba(247, 248, 252, 0.85)' }}>
                <Link to="/login" onClick={markBypassIntroOnce} className="bm-login-forgot">
                  <ArrowLeftOutlined /> Đã có tài khoản? Quay lại đăng nhập
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
  )
}
