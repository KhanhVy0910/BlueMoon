import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Checkbox, Form, Input } from 'antd'
import { CloseOutlined, LockOutlined, MailOutlined } from '@ant-design/icons'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../lib/api'
import { BrandLogoIcon } from '../BrandIcons'
import { triggerPostLoginSplash } from '../PostLoginSplash'

const REMEMBER_USERNAME_KEY = 'bm_remember_username'

const demoAccounts = [
    { label: 'Quản trị viên', username: 'admin' },
    { label: 'Kế toán', username: 'ketoan' },
    { label: 'Cư dân', username: 'resident' },
]

export function LoginModalCard({
    onClose,
    onReplayIntro,
}: {
    onClose: () => void
    onReplayIntro: () => void
}) {
    const { login } = useAuth()
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const [form] = Form.useForm()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [selectedRole, setSelectedRole] = useState<string | null>(null)

    const savedUsername =
        typeof window !== 'undefined' ? localStorage.getItem(REMEMBER_USERNAME_KEY) ?? '' : ''

    const submit = async (values: {
        username: string
        password: string
        remember?: boolean
    }) => {
        setLoading(true)
        setError(null)
        try {
            const cleanUsername = values.username.trim()
            if (values.remember) {
                localStorage.setItem(REMEMBER_USERNAME_KEY, cleanUsername)
            } else {
                localStorage.removeItem(REMEMBER_USERNAME_KEY)
            }
            const result = await login(cleanUsername, values.password)
            triggerPostLoginSplash(result.user?.fullName)
            navigate(result.redirect, { replace: true })
        } catch (err) {
            setError(errorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="bm-login-overlay" role="dialog" aria-modal="true" aria-labelledby="bm-login-heading">
            <div className="bm-login-modal">
                <button
                    type="button"
                    className="bm-login-close"
                    onClick={onClose}
                    aria-label="Đóng màn hình đăng nhập và quay lại Welcome"
                    title="Quay lại Welcome"
                >
                    <CloseOutlined />
                </button>

                <div
                    className="bm-login-modal-brand bm-clickable-brand"
                    onClick={onReplayIntro}
                    role="button"
                    tabIndex={0}
                    title="Trang chủ Blue Moon"
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onReplayIntro()}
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

                <h1 id="bm-login-heading" className="bm-login-modal-title">
                    Đăng nhập hệ thống
                </h1>
                <p className="bm-login-modal-desc">
                    Quản lý và vận hành chung cư trên một nền tảng duy nhất.
                </p>

                {params.get('expired') ? (
                    <Alert
                        type="warning"
                        showIcon
                        style={{ marginBottom: 14 }}
                        title="Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại."
                    />
                ) : null}
                {error ? (
                    <Alert type="error" showIcon style={{ marginBottom: 14 }} title={error} />
                ) : null}

                <Form
                    form={form}
                    layout="vertical"
                    requiredMark={false}
                    onFinish={submit}
                    initialValues={{
                        username: savedUsername,
                        password: '',
                        remember: Boolean(savedUsername),
                    }}
                >
                    <Form.Item
                        name="username"
                        label="Tên đăng nhập hoặc email"
                        rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập hoặc email' }]}
                    >
                        <Input
                            size="large"
                            prefix={<MailOutlined style={{ color: 'var(--bm-muted)' }} />}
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
                            prefix={<LockOutlined style={{ color: 'var(--bm-muted)' }} />}
                            placeholder="••••••••"
                            autoComplete="current-password"
                        />
                    </Form.Item>

                    <div className="bm-login-meta-row">
                        <Form.Item name="remember" valuePropName="checked" noStyle>
                            <Checkbox className="bm-login-remember">Ghi nhớ tài khoản</Checkbox>
                        </Form.Item>
                        <Link to="/forgot-password" className="bm-login-forgot">
                            Quên mật khẩu?
                        </Link>
                    </div>

                    <Button type="primary" size="large" htmlType="submit" loading={loading} block>
                        Đăng nhập
                    </Button>
                </Form>

                {selectedRole === 'resident' ? (
                    <div
                        style={{
                            textAlign: 'center',
                            marginTop: 14,
                            fontSize: 12.5,
                            color: 'rgba(216, 212, 227, 0.85)',
                        }}
                    >
                        Chưa có tài khoản cư dân?{' '}
                        <Link to="/register" className="bm-login-forgot">
                            Đăng ký ngay
                        </Link>
                    </div>
                ) : null}

                <div className="bm-demo-accounts bm-demo-accounts--dark">
                    <div className="bm-demo-accounts-head">
                        <span>Tài khoản demo · mật khẩu chung 123456</span>
                    </div>
                    <div className="bm-demo-chips">
                        {demoAccounts.map((account) => (
                            <button
                                type="button"
                                key={account.username}
                                className="bm-demo-chip"
                                onClick={() => {
                                    setSelectedRole(account.username)
                                    form.setFieldsValue({ username: account.username, password: '123456' })
                                }}
                            >
                                {account.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
