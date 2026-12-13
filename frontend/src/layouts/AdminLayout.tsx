import { useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { App as AntApp, Avatar, Badge, Button, Dropdown, Form, Input, Modal, Select, Tooltip, type MenuProps } from 'antd'
import {
  AuditOutlined, BankOutlined, BarChartOutlined, BellOutlined, CaretRightOutlined,
  DashboardOutlined, DownOutlined, LockOutlined, LogoutOutlined, MenuFoldOutlined,
  MenuUnfoldOutlined, SafetyCertificateOutlined, SettingOutlined, TeamOutlined,
  ToolOutlined, UserOutlined, WalletOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { useUi } from '../context/UiContext'
import { navigation, routeTitles, systemNavigation } from '../lib/access'
import { api, errorMessage } from '../lib/api'
import { dateTime, fullNameInitials, roleLabels } from '../lib/format'
import { useFetch, useIsMobile } from '../lib/hooks'
import type { Announcement } from '../types'

const iconMap: Record<string, React.ReactNode> = {
  dashboard: <DashboardOutlined />,
  building: <BankOutlined />,
  team: <TeamOutlined />,
  wallet: <WalletOutlined />,
  tool: <ToolOutlined />,
  chart: <BarChartOutlined />,
  bell: <BellOutlined />,
  user: <UserOutlined />,
  audit: <AuditOutlined />,
  safety: <SafetyCertificateOutlined />,
  setting: <SettingOutlined />,
}

export function AdminLayout() {
  const { user, logout } = useAuth()
  const { buildings, periods, buildingId, setBuildingId, periodId, setPeriodId } = useUi()
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useIsMobile()
  const { modal, message } = AntApp.useApp()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('bm_sidebar') === 'collapsed')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordForm] = Form.useForm()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const { data: announcements } = useFetch<Announcement[]>(user ? '/announcements?status=PUBLISHED' : null)

  useEffect(() => setMobileOpen(false), [location.pathname, location.search])

  useEffect(() => {
    const group = navigation.find((g) => g.children?.some((c) => location.pathname.startsWith(c.path)))
    if (group) setOpenGroups((prev) => ({ ...prev, [group.key]: true }))
  }, [location.pathname])

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('bm_sidebar', next ? 'collapsed' : 'expanded')
  }

  const handleLogout = () => {
    modal.confirm({
      title: 'Đăng xuất khỏi hệ thống?',
      content: 'Bạn có chắc muốn kết thúc phiên làm việc hiện tại?',
      okText: 'Đăng xuất',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        await logout()
        navigate('/login', { replace: true })
      },
    })
  }

  const submitPassword = async () => {
    try {
      const values = await passwordForm.validateFields()
      if (values.newPassword !== values.confirmPassword) {
        message.error('Mật khẩu xác nhận không khớp')
        return
      }
      setPasswordLoading(true)
      await api.post('/auth/change-password', { oldPassword: values.oldPassword, newPassword: values.newPassword })
      message.success('Đổi mật khẩu thành công')
      setPasswordOpen(false)
      passwordForm.resetFields()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(errorMessage(error))
    } finally {
      setPasswordLoading(false)
    }
  }

  const title = useMemo(() => {
    const key = Object.keys(routeTitles).filter((p) => location.pathname.startsWith(p)).sort((a, b) => b.length - a.length)[0]
    return key ? routeTitles[key] : 'Blue Moon'
  }, [location.pathname])

  const userMenu: MenuProps['items'] = [
    { key: 'profile', label: 'Hồ sơ cá nhân', icon: <UserOutlined /> },
    { key: 'password', label: 'Đổi mật khẩu', icon: <LockOutlined /> },
    { type: 'divider' },
    { key: 'logout', label: 'Đăng xuất', icon: <LogoutOutlined />, danger: true },
  ]

  const notificationMenu = (
    <div style={{ width: 330, maxHeight: 360, overflowY: 'auto' }} className="bm-panel">
      <div style={{ padding: '12px 14px', borderBottom: '1px solid #f0f1f4', fontWeight: 650, fontSize: 12 }}>Thông báo mới nhất</div>
      {(announcements ?? []).slice(0, 5).map((item) => (
        <div key={item.id} className="bm-notification-item" style={{ padding: '10px 14px', cursor: 'pointer' }} onClick={() => { setNotificationsOpen(false); navigate('/admin/announcements') }}>
          <div style={{ fontSize: 11.5, fontWeight: 600 }}>{item.title}</div>
          <div style={{ fontSize: 10, color: '#7C8492', marginTop: 2 }}>{dateTime(item.publishedAt)}</div>
        </div>
      ))}
      {!announcements?.length ? <div style={{ padding: 24, textAlign: 'center', color: '#7C8492', fontSize: 11 }}>Chưa có thông báo</div> : null}
    </div>
  )

  const renderNavItem = (item: { key: string; label: string; path: string; roles: string[]; icon?: string }) => {
    if (!user || !item.roles.includes(user.role)) return null
    const active = location.pathname === item.path
    const content = (
      <Link key={item.key} to={item.path} className={`bm-nav-link ${active ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
        {item.icon ? <span className="bm-nav-icon">{iconMap[item.icon]}</span> : null}
        <span className="bm-nav-label">{item.label}</span>
      </Link>
    )
    return collapsed && !isMobile ? <Tooltip key={item.key} title={item.label} placement="right">{content}</Tooltip> : content
  }

  const sidebar = (
    <aside className={`bm-sider ${collapsed ? 'collapsed' : ''} ${isMobile && mobileOpen ? 'mobile-open' : ''}`}>
      <div className="bm-brand" onClick={() => navigate('/admin/dashboard')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/dashboard')}>
        <span className="bm-brand-mark"><span style={{ fontSize: 20, lineHeight: 1 }}>◑</span></span>
        <div className="bm-brand-text">
          <div className="bm-brand-name">Blue <span>Moon</span></div>
          <div className="bm-brand-sub">Apartment Management</div>
        </div>
      </div>
      <nav className="bm-nav">
        <div className="bm-nav-section">Main menu</div>
        {navigation.map((group) => {
          if (!user || !group.roles.includes(user.role)) return null
          if (group.children) {
            const visible = group.children.filter((c) => user && c.roles.includes(user.role))
            if (!visible.length) return null
            const isOpen = openGroups[group.key]
            return (
              <div className="bm-nav-group" key={group.key}>
                <button type="button" className="bm-nav-group-head" onClick={() => setOpenGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}>
                  <span className="bm-nav-icon">{iconMap[group.icon ?? '']}</span>
                  <span className="bm-nav-label">{group.label}</span>
                  <span className={`bm-nav-arrow ${isOpen ? 'open' : ''}`}><CaretRightOutlined /></span>
                </button>
                {!collapsed || isMobile ? (
                  <div className="bm-subnav" style={{ display: isOpen ? 'flex' : 'none' }}>
                    {visible.map((child) => renderNavItem(child))}
                  </div>
                ) : null}
              </div>
            )
          }
          return renderNavItem(group as { key: string; label: string; path: string; roles: string[]; icon?: string })
        })}
        {systemNavigation.some((item) => user && item.roles.includes(user.role)) ? (
          <>
            <div className="bm-nav-section" style={{ marginTop: 10 }}>System</div>
            {systemNavigation.map((item) => renderNavItem(item))}
          </>
        ) : null}
      </nav>
    </aside>
  )

  return (
    <div className="bm-shell">
      {sidebar}
      {isMobile && mobileOpen ? <div style={{ position: 'fixed', inset: 0, background: 'rgba(16,24,40,.35)', zIndex: 90 }} onClick={() => setMobileOpen(false)} /> : null}
      <div className={`bm-main ${collapsed ? 'collapsed' : ''}`}>
        <header className="bm-header">
          <button type="button" className="bm-icon-btn" onClick={() => (isMobile ? setMobileOpen((v) => !v) : toggleCollapsed())} aria-label="Thu gọn menu">
            {collapsed && !isMobile ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </button>
          <div className="bm-breadcrumb">
            <div className="bm-breadcrumb-title">{title}</div>
            <div className="bm-breadcrumb-path">Blue Moon / {title}</div>
          </div>
          <div className="bm-header-actions">
            <div className="bm-header-filters">
              <Select size="small" value={buildingId ?? 'ALL'} onChange={(v) => setBuildingId(v === 'ALL' ? null : Number(v))} style={{ width: 150 }}
                options={[{ label: 'Tất cả tòa nhà', value: 'ALL' }, ...buildings.map((b) => ({ label: `Tòa ${b.code}`, value: b.id }))]} />
              {periods.length ? (
                <Select size="small" value={periodId ?? undefined} onChange={(v) => setPeriodId(Number(v))} style={{ width: 150 }} placeholder="Kỳ báo cáo"
                  options={periods.map((p) => ({ label: p.name, value: p.id }))} />
              ) : null}
            </div>
            <Dropdown open={notificationsOpen} onOpenChange={setNotificationsOpen} trigger={['click']} popupRender={() => notificationMenu}>
              <button type="button" className="bm-icon-btn" aria-label="Thông báo">
                <Badge dot color="#F46B35" offset={[-2, 2]}><BellOutlined /></Badge>
              </button>
            </Dropdown>
            <Dropdown menu={{ items: userMenu, onClick: ({ key }) => {
              if (key === 'profile') navigate('/profile')
              if (key === 'password') { passwordForm.resetFields(); setPasswordOpen(true) }
              if (key === 'logout') handleLogout()
            } }} trigger={['click']}>
              <div className="bm-header-user">
                <Avatar size={34} style={{ background: 'linear-gradient(145deg,#0F5964,#147886)', fontSize: 12, fontWeight: 700 }}>{fullNameInitials(user?.fullName)}</Avatar>
                <div style={{ minWidth: 0 }}>
                  <div className="bm-header-user-name">{user?.fullName}</div>
                  <div className="bm-header-user-role">{roleLabels[user?.role ?? ''] ?? user?.role}</div>
                </div>
                <DownOutlined style={{ fontSize: 9, color: '#8A919E' }} />
              </div>
            </Dropdown>
          </div>
        </header>
        <main className="bm-content"><Outlet /></main>
      </div>

      <Modal open={passwordOpen} title="Đổi mật khẩu" onCancel={() => setPasswordOpen(false)} onOk={submitPassword} okText="Cập nhật" cancelText="Hủy" confirmLoading={passwordLoading} destroyOnHidden>
        <Form form={passwordForm} layout="vertical">
          <Form.Item name="oldPassword" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại' }]}><Input.Password /></Form.Item>
          <Form.Item name="newPassword" label="Mật khẩu mới" rules={[{ required: true, min: 6, message: 'Tối thiểu 6 ký tự' }]}><Input.Password /></Form.Item>
          <Form.Item name="confirmPassword" label="Nhập lại mật khẩu mới" rules={[{ required: true, message: 'Nhập lại mật khẩu' }]}><Input.Password /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
