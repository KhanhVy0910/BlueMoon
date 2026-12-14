import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Col, Form, Input, Result, Row, Select } from 'antd'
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
import { useLightTheme } from '../lib/lightTheme'
import { useGraphicsSettings } from '../lib/graphicsSettings'
import { CityScene } from '../components/login/CityScene'
import { SnowfallOverlay } from '../components/login/SnowfallOverlay'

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
  buildingId?: number
  floorId?: number
  apartmentCode?: string
  password: string
  confirmPassword: string
}

const noop = () => {}

export function RegisterPage() {
  const { user, loading: authLoading } = useAuth()
  const { lightsOn } = useLightTheme()
  const {
    mode: graphicsMode,
    config: graphicsConfig,
    isMobile,
    snowfallEnabled,
  } = useGraphicsSettings()
  const navigate = useNavigate()
  const [form] = Form.useForm<RegisterFormValues>()

  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [buildings, setBuildings] = useState<RegisterBuildingOption[]>([])
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | undefined>(undefined)
  const [selectedFloorId, setSelectedFloorId] = useState<number | undefined>(undefined)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)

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

  const selectedBuilding = useMemo(
    () => buildings.find((b) => b.id === selectedBuildingId) ?? null,
    [buildings, selectedBuildingId],
  )

  const floors = selectedBuilding?.floors ?? []

  const selectedFloor = useMemo(
    () => floors.find((f) => f.id === selectedFloorId) ?? null,
    [floors, selectedFloorId],
  )

  const apartments = selectedFloor?.apartments ?? []

  const handleBackToLogin = useCallback(() => {
    markBypassIntroOnce()
    navigate('/login')
  }, [navigate])

  const handleBuildingChange = (buildingId?: number) => {
    setSelectedBuildingId(buildingId)
    setSelectedFloorId(undefined)
    form.setFieldsValue({ floorId: undefined, apartmentCode: undefined })
  }

  const handleFloorChange = (floorId?: number) => {
    setSelectedFloorId(floorId)
    form.setFieldsValue({ apartmentCode: undefined })
  }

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
    <div className="bm-entry-viewport">
      <CityScene
        mode="background"
        lightsOn={lightsOn}
        snowEnabled={snowfallEnabled}
        compactMode={isMobile}
        graphicsMode={graphicsMode}
        reducedMotion={reducedMotion}
        onIntroComplete={noop}
        onSkipIntro={noop}
      />

      <div className="bm-login-overlay" role="dialog" aria-modal="true" aria-labelledby="bm-register-heading">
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
              <span style={{ fontSize: 20, lineHeight: 1 }}>◐</span>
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
                Điền thông tin cá nhân và chọn căn hộ của bạn. Quản trị viên sẽ đối chiếu hồ sơ và phê duyệt tài khoản.
              </p>

              {error ? <Alert type="error" showIcon style={{ marginBottom: 14 }} title={error} /> : null}

              <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
                <Row gutter={12}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="fullName"
                      label="Họ và tên"
                      rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                    >
                      <Input size="large" prefix={<UserOutlined style={{ color: '#8FA6B2' }} />} placeholder="Nguyễn Văn A" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="username"
                      label="Tên đăng nhập"
                      rules={[
                        { required: true, message: 'Nhập tên đăng nhập' },
                        { pattern: /^\S+$/, message: 'Không chứa khoảng trắng' },
                      ]}
                    >
                      <Input size="large" prefix={<UserOutlined style={{ color: '#8FA6B2' }} />} placeholder="nguyenvana" autoComplete="username" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={12}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="email"
                      label="Email"
                      rules={[
                        { required: true, message: 'Vui lòng nhập email' },
                        { type: 'email', message: 'Email không hợp lệ' },
                      ]}
                    >
                      <Input size="large" prefix={<MailOutlined style={{ color: '#8FA6B2' }} />} placeholder="nguyenvana@gmail.com" autoComplete="email" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item name="phone" label="Số điện thoại">
                      <Input size="large" prefix={<PhoneOutlined style={{ color: '#8FA6B2' }} />} placeholder="0901234567" />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item name="idNumber" label="Số CCCD / CMND">
                  <Input size="large" prefix={<IdcardOutlined style={{ color: '#8FA6B2' }} />} placeholder="001099000123" />
                </Form.Item>

                <Row gutter={12}>
                  <Col xs={24} sm={8}>
                    <Form.Item name="buildingId" label="Tòa nhà">
                      <Select
                        size="large"
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        loading={optionsLoading}
                        placeholder="Chọn tòa"
                        onChange={handleBuildingChange}
                        options={buildings.map((b) => ({
                          value: b.id,
                          label: b.name ? `${b.code} - ${b.name}` : b.code,
                        }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="floorId" label="Tầng">
                      <Select
                        size="large"
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        disabled={!selectedBuildingId}
                        placeholder={selectedBuildingId ? 'Chọn tầng' : 'Chọn tòa trước'}
                        onChange={handleFloorChange}
                        options={floors.map((f) => ({
                          value: f.id,
                          label: `Tầng ${f.floorNumber}`,
                        }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="apartmentCode" label="Mã căn hộ">
                      <Select
                        size="large"
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        disabled={!selectedFloorId}
                        placeholder={selectedFloorId ? 'Chọn căn hộ' : 'Chọn tầng trước'}
                        options={apartments.map((a) => ({
                          value: a.apartmentCode,
                          label: a.apartmentCode,
                        }))}
                      />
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
                      <Input.Password size="large" prefix={<LockOutlined style={{ color: '#8FA6B2' }} />} placeholder="••••••••" autoComplete="new-password" />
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
                      <Input.Password size="large" prefix={<LockOutlined style={{ color: '#8FA6B2' }} />} placeholder="••••••••" autoComplete="new-password" />
                    </Form.Item>
                  </Col>
                </Row>

                <Button type="primary" size="large" htmlType="submit" loading={loading} block style={{ marginTop: 4 }}>
                  Gửi yêu cầu đăng ký
                </Button>
              </Form>

              <div style={{ textAlign: 'center', marginTop: 16, fontSize: 12.5, color: 'rgba(203, 224, 234, 0.85)' }}>
                <Link to="/login" onClick={markBypassIntroOnce} className="bm-login-forgot">
                  <ArrowLeftOutlined /> Đã có tài khoản? Quay lại đăng nhập
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      <SnowfallOverlay
        count={graphicsConfig.snowfallCount}
        maxDpr={graphicsConfig.snowfallMaxDpr}
        enabled={snowfallEnabled}
        reducedMotion={reducedMotion}
      />
    </div>
  )
}
