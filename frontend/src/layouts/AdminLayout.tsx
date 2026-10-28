import { useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  App as AntApp,
  Avatar,
  Badge,
  Button,
  Dropdown,
  Form,
  Input,
  Modal,
  Select,
  Tooltip,
  type MenuProps,
} from 'antd'
import {
  AuditOutlined,
  BankOutlined,
  BarChartOutlined,
  BellOutlined,
  CaretRightOutlined,
  CustomerServiceOutlined,
  DashboardOutlined,
  DownOutlined,
  FileSearchOutlined,
  FundOutlined,
  LockOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  QuestionCircleOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
  ToolOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { useUi } from '../context/UiContext'
import { navigation, routeTitles, systemNavigation } from '../lib/access'
import { api, errorMessage } from '../lib/api'
import { fullNameInitials, roleLabels, dateTime } from '../lib/format'
import { useFetch, useIsMobile } from '../lib/hooks'
import type { Announcement } from '../types'

const iconMap: Record<string, React.ReactNode> = {
  dashboard: <DashboardOutlined />,
  building: <BankOutlined />,
  team: <TeamOutlined />,
  wallet: <WalletOutlined />,
  service: <CustomerServiceOutlined />,
  tool: <ToolOutlined />,
  chart: <BarChartOutlined />,
  user: <UserOutlined />,
  safety: <SafetyCertificateOutlined />,
  audit: <AuditOutlined />,
  setting: <SettingOutlined />,
}

const isItemActive = (itemPath: string, currentPath: string, currentSearch: string) => {
  const [path, search] = itemPath.split('?')
  if (search) return currentPath === path && currentSearch === `?${search}`
  if (path === '/admin/finance') return currentPath === path
  if (path === '/admin/maintenance') return currentPath === path && !currentSearch
  return currentPath === path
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
  const [helpOpen, setHelpOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordForm] = Form.useForm()
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const canSeePeriod = user && ['ADMIN', 'MANAGER', 'ACCOUNTANT'].includes(user.role)
  const announcementUrl = user && user.role !== 'RESIDENT' ? '/announcements?status=PUBLISHED' : null
  const { data: announcements } = useFetch<Announcement[]>(announcementUrl)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const activeGroup = navigation.find((group) =>
      group.children?.some((child) => isItemActive(child.path, location.pathname, location.search)),
    )
    if (activeGroup) setOpenGroups((prev) => ({ ...prev, [activeGroup.key]: true }))
  }, [location.pathname, location.search])

  useEffect(() => {
    if (user && !['ADMIN', 'MANAGER', 'ACCOUNTANT'].includes(user.role)) {
      setPeriodId(null)
    }
  }, [user, setPeriodId])

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('bm_sidebar', next ? 'collapsed' : 'expanded')
  }

  const handleLogout = () => {
    modal.confirm({
      title: 'Đăng xuất khỏi hệ thống?',
      content: 'Bạn có chắc chắn muốn kết thúc phiên làm việc hiện tại?',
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
      await api.post('/auth/change-password', {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      })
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

  const breadcrumb = useMemo(() => {
    const path = location.pathname
    const exact = routeTitles[path]
    let title = exact
    if (!title) {
      const key = Object.keys(routeTitles)
        .filter((item) => path.startsWith(item))
        .sort((a, b) => b.length - a.length)[0]
      title = key ? routeTitles[key] : 'Blue Moon'
    }
    if (path.startsWith('/admin/apartments/')) title = 'Chi tiết căn hộ'
    if (path.startsWith('/admin/residents/')) title = 'Chi tiết cư dân'
    if (path.startsWith('/admin/invoices/')) title = 'Chi tiết hóa đơn'
    if (path.startsWith('/admin/requests/')) title = 'Chi tiết yêu cầu'

    const group = navigation.find((item) =>
      item.children?.some((child) => {
        const childPath = child.path.split('?')[0]
        return path === childPath || path.startsWith(`${childPath}/`)
      }),
    )
    const system = systemNavigation.find((item) => path.startsWith(item.path))
    const parts = ['Tổng quan']
    if (group && path !== '/admin/dashboard') parts.push(group.label)
    if (system) parts.push('Hệ thống')
    if (title && title !== 'Tổng quan') parts.push(title)
    return { title: title ?? 'Blue Moon', path: parts.join(' / ') }
  }, [location.pathname])

  const userMenu: MenuProps['items'] = [
    { key: 'profile', label: 'Hồ sơ cá nhân', icon: <UserOutlined /> },
    { key: 'password', label: 'Đổi mật khẩu', icon: <LockOutlined /> },
    { type: 'divider' },
    { key: 'logout', label: 'Đăng xuất', icon: <LogoutOutlined />, danger: true },
  ]

  const handleUserMenu: MenuProps['onClick'] = ({ key }) => {
    if (key === 'profile') navigate('/profile')
    if (key === 'password') {
      passwordForm.resetFields()
      setPasswordOpen(true)
    }
    if (key === 'logout') handleLogout()
  }

  const notificationMenu = (
    <div style={{ width: 330, maxHeight: 360, overflowY: 'auto' }} className="bm-panel" onClick={(e) => e.stopPropagation()}>
      <div style={{ padding: '12px 14px', borderBottom: '1px solid #f0f1f4', fontWeight: 650, fontSize: 12 }}>
        Thông báo mới nhất
      </div>
      {(announcements ?? []).slice(0, 5).map((item) => (
        <div
          key={item.id}
          className="bm-notification-item"
          style={{ padding: '10px 14px', cursor: 'pointer' }}
          onClick={() => {
            setNotificationsOpen(false)
            navigate('/admin/announcements')
          }}
        >
          <div
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              marginTop: 5,
              flex: '0 0 auto',
              background: item.priority === 'URGENT' ? '#E45151' : item.priority === 'HIGH' ? '#F3A62D' : '#F46B35',
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.4 }}>{item.title}</div>
            <div style={{ fontSize: 10, color: '#7C8492', marginTop: 2 }}>
              {dateTime(item.publishedAt)} · {item.createdBy ?? 'Ban quản lý'}
            </div>
          </div>
        </div>
      ))}
      {!announcements?.length ? (
        <div style={{ padding: 24, textAlign: 'center', color: '#7C8492', fontSize: 11 }}>Chưa có thông báo mới</div>
      ) : null}
      <div style={{ padding: '8px 14px', textAlign: 'center', borderTop: '1px solid #f0f1f4' }}>
        <Button type="link" size="small" onClick={() => navigate('/admin/announcements')}>
          Xem tất cả thông báo
        </Button>
      </div>
    </div>
  )

  const renderNavItem = (item: { key: string; label: string; path: string; roles: string[]; icon?: string }) => {
    if (!user || !item.roles.includes(user.role)) return null
    const active = isItemActive(item.path, location.pathname, location.search)
    const content = (
      <Link
        key={item.key}
        to={item.path}
        className={`bm-nav-link ${active ? 'active' : ''}`}
        onClick={() => setMobileOpen(false)}
      >
        {item.icon ? <span className="bm-nav-icon">{iconMap[item.icon]}</span> : null}
        <span className="bm-nav-label">{item.label}</span>
      </Link>
    )
    return collapsed && !isMobile ? (
      <Tooltip key={item.key} title={item.label} placement="right">
        {content}
      </Tooltip>
    ) : (
      content
    )
  }

  const renderSidebar = () => (
    <aside className={`bm-sider ${collapsed ? 'collapsed' : ''} ${isMobile && mobileOpen ? 'mobile-open' : ''}`}>
      <div
        className="bm-brand"
        onClick={() => navigate('/admin/dashboard')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/dashboard')}
      >
        <span className="bm-brand-mark">
          <span style={{ fontSize: 20, lineHeight: 1 }}>◐</span>
        </span>
        <div className="bm-brand-text">
          <div className="bm-brand-name">
            Blue <span>Moon</span>
          </div>
          <div className="bm-brand-sub">Apartment Management System</div>
        </div>
      </div>

      <nav className="bm-nav">
        <div className="bm-nav-section">Main menu</div>
        {navigation.map((group) => {
          const visibleChildren = group.children?.filter((child) => user && child.roles.includes(user.role))
          if (!user || !group.roles.includes(user.role)) return null
          if (group.children) {
            if (!visibleChildren?.length) return null
            const groupActive = visibleChildren.some((child) =>
              isItemActive(child.path, location.pathname, location.search),
            )
            const isOpen = openGroups[group.key]
            const head = (
              <button
                key={group.key}
                type="button"
                className="bm-nav-group-head"
                onClick={() => {
                  if (collapsed && !isMobile) {
                    navigate(visibleChildren[0].path)
                  } else {
                    setOpenGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                  }
                }}
              >
                <span className="bm-nav-icon" style={{ color: groupActive ? '#F46B35' : undefined }}>
                  {iconMap[group.icon]}
                </span>
                <span className="bm-nav-label" style={{ color: groupActive ? '#202631' : undefined, fontWeight: groupActive ? 650 : 500 }}>
                  {group.label}
                </span>
                <span className={`bm-nav-arrow ${isOpen ? 'open' : ''}`}>
                  <CaretRightOutlined />
                </span>
              </button>
            )
            return (
              <div className="bm-nav-group" key={group.key}>
                {collapsed && !isMobile ? (
                  <Tooltip title={group.label} placement="right">
                    {head}
                  </Tooltip>
                ) : (
                  head
                )}
                {!collapsed || isMobile ? (
                  <div className="bm-subnav" style={{ display: isOpen ? 'flex' : 'none' }}>
                    {visibleChildren.map((child) => renderNavItem(child))}
                  </div>
                ) : null}
              </div>
            )
          }
          return renderNavItem(group as { key: string; label: string; path: string; roles: string[]; icon?: string })
        })}

        {systemNavigation.some((item) => user && item.roles.includes(user.role)) ? (
          <>
            <div className="bm-nav-section" style={{ marginTop: 10 }}>
              System
            </div>
            {systemNavigation.map((item) => renderNavItem(item))}
          </>
        ) : null}
      </nav>

      {!collapsed || isMobile ? (
        <div className="bm-sidebar-footer">
          <div className="bm-sidebar-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 650 }}>
              <QuestionCircleOutlined /> Cần hỗ trợ?
            </div>
            <p>Hotline 1900 6868 · support@bluemoon.vn</p>
          </div>
        </div>
      ) : null}
    </aside>
  )

  return (
    <div className="bm-shell">
      {renderSidebar()}
      {isMobile && mobileOpen ? (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(16,24,40,.35)', zIndex: 90 }}
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className={`bm-main ${collapsed ? 'collapsed' : ''}`}>
        <header className="bm-header">
          <button
            type="button"
            className="bm-icon-btn"
            onClick={() => (isMobile ? setMobileOpen((v) => !v) : toggleCollapsed())}
            aria-label="Thu gọn menu"
          >
            {collapsed && !isMobile ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </button>
          <div className="bm-breadcrumb">
            <div className="bm-breadcrumb-title">{breadcrumb.title}</div>
            <div className="bm-breadcrumb-path">
              <FundOutlined style={{ marginRight: 4 }} />
              {breadcrumb.path}
            </div>
          </div>

          <div className="bm-header-actions">
            <div className="bm-header-filter">
              <Select
                size="small"
                value={buildingId ?? 'ALL'}
                onChange={(value) => setBuildingId(value === 'ALL' ? null : Number(value))}
                style={{ width: 150 }}
                options={[{ label: 'Tất cả tòa nhà', value: 'ALL' }, ...buildings.map((b) => ({ label: `Tòa ${b.code}`, value: b.id }))]}
              />
            </div>
            {canSeePeriod && periods.length ? (
              <div className="bm-header-filter">
                <Select
                  size="small"
                  value={periodId ?? undefined}
                  onChange={(value) => setPeriodId(Number(value))}
                  style={{ width: 140 }}
                  options={periods.map((p) => ({ label: p.name, value: p.id }))}
                  placeholder="Kỳ báo cáo"
                />
              </div>
            ) : null}
            <Dropdown
              open={notificationsOpen}
              onOpenChange={setNotificationsOpen}
              trigger={['click']}
              popupRender={() => notificationMenu}
            >
              <button type="button" className="bm-icon-btn" aria-label="Thông báo">
                <Badge dot color="#F46B35" offset={[-2, 2]}>
                  <BellOutlined />
                </Badge>
              </button>
            </Dropdown>
            <Tooltip title="Trợ giúp">
              <button type="button" className="bm-icon-btn" onClick={() => setHelpOpen(true)} aria-label="Trợ giúp">
                <QuestionCircleOutlined />
              </button>
            </Tooltip>
            <Dropdown menu={{ items: userMenu, onClick: handleUserMenu }} trigger={['click']}>
              <div className="bm-header-user">
                <Avatar
                  size={34}
                  style={{ background: 'linear-gradient(145deg,#0F5964,#147886)', fontSize: 12, fontWeight: 700 }}
                >
                  {fullNameInitials(user?.fullName)}
                </Avatar>
                <div style={{ minWidth: 0 }}>
                  <div className="bm-header-user-name">{user?.fullName}</div>
                  <div className="bm-header-user-role">{roleLabels[user?.role ?? ''] ?? user?.role}</div>
                </div>
                <DownOutlined style={{ fontSize: 9, color: '#8A919E' }} />
              </div>
            </Dropdown>
          </div>
        </header>

        <main className="bm-content">
          <Outlet />
        </main>
      </div>

      <Modal
        open={helpOpen}
        title="Trung tâm hỗ trợ Blue Moon"
        onCancel={() => setHelpOpen(false)}
        footer={<Button onClick={() => setHelpOpen(false)}>Đóng</Button>}
      >
        <div className="bm-stack">
          <div className="bm-note">
            Đội ngũ ban quản lý hỗ trợ cư dân và nhân viên trong giờ hành chính. Hotline <strong>1900 6868</strong> · Email{' '}
            <strong>support@bluemoon.vn</strong>.
          </div>
          <div className="bm-note">
            Tài liệu API đang chạy tại <a href="/swagger-ui/index.html" target="_blank" rel="noreferrer">/swagger-ui</a>.
          </div>
        </div>
      </Modal>

      <Modal
        open={passwordOpen}
        title="Đổi mật khẩu"
        onCancel={() => setPasswordOpen(false)}
        onOk={submitPassword}
        okText="Cập nhật"
        cancelText="Hủy"
        confirmLoading={passwordLoading}
        destroyOnHidden
      >
        <Form form={passwordForm} layout="vertical" requiredMark>
          <Form.Item name="oldPassword" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại' }]}>
            <Input.Password placeholder="••••••••" />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="Mật khẩu mới"
            rules={[
              { required: true, message: 'Nhập mật khẩu mới' },
              { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
            ]}
          >
            <Input.Password placeholder="Ít nhất 6 ký tự" />
          </Form.Item>
          <Form.Item name="confirmPassword" label="Nhập lại mật khẩu mới" rules={[{ required: true, message: 'Nhập lại mật khẩu mới' }]}>
            <Input.Password placeholder="••••••••" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
