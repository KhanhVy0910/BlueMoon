import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { App as AntApp, Avatar, Badge, Button, Dropdown, Form, Input, Modal, Tooltip, type MenuProps } from 'antd'
import {
  AuditOutlined, BankOutlined, BarChartOutlined, BellOutlined, BulbFilled, BulbOutlined,
  CaretRightOutlined, DashboardOutlined, DatabaseOutlined, DownOutlined, LockOutlined, LogoutOutlined,
  MenuFoldOutlined, MenuUnfoldOutlined, QuestionCircleOutlined, SafetyCertificateOutlined,
  SettingOutlined, TeamOutlined, ToolOutlined, UserOutlined, WalletOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { navigation, routeTitles, systemNavigation } from '../lib/access'
import { api, errorMessage } from '../lib/api'
import { dateTime, fullNameInitials, roleLabels } from '../lib/format'
import { markBypassIntroOnce } from '../lib/introFlow'
import { useLightTheme } from '../lib/lightTheme'
import { useFetch, useIsMobile } from '../lib/hooks'
import {
  AdminRouteTransition,
  SIDEBAR_TRANSITION_EASING,
  SIDEBAR_TRANSITION_MS,
} from '../components/AdminRouteTransition'
import { OnboardingTour } from '../components/OnboardingTour'
import { AssistantWidget } from '../components/AssistantWidget'
import { BrandLogoIcon } from '../components/BrandIcons'
import { LanguageToggle } from '../components/LanguageToggle'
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
  database: <DatabaseOutlined />,
  safety: <SafetyCertificateOutlined />,
  setting: <SettingOutlined />,
}

export function AdminLayout() {
  const { user, logout } = useAuth()
  const { lightsOn, toggleLights } = useLightTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useIsMobile()
  const { modal, message } = AntApp.useApp()
  const [pinnedOpen, setPinnedOpen] = useState(() => localStorage.getItem('bm_sidebar_pinned') === 'true')
  const [hoverOpen, setHoverOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const group = navigation.find((g) => g.children?.some((c) => location.pathname.startsWith(c.path)))
    return group ? { [group.key]: true } : {}
  })
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null)
  const closeHoverTimerRef = useRef<number | null>(null)
  const adminNavRef = useRef<HTMLElement | null>(null)
  const activePillRef = useRef<HTMLSpanElement | null>(null)
  const prevPillRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null)
  const lastKnownPillRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null)
  const activeAnimationRef = useRef<Animation | null>(null)
  const flipRafRef = useRef<number | null>(null)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordForm] = Form.useForm()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const { data: announcements } = useFetch<Announcement[]>(user ? '/announcements?status=PUBLISHED' : null)

  useEffect(() => setMobileOpen(false), [location.pathname, location.search])

  const sidebarVisible = isMobile ? mobileOpen : pinnedOpen || hoverOpen
  const sidebarCollapsed = !isMobile && !sidebarVisible

  const measureActivePillRect = useCallback(() => {
    const nav = adminNavRef.current
    const pill = activePillRef.current
    if (!nav || !pill) return null
    const rect = pill.getBoundingClientRect()
    const navRect = nav.getBoundingClientRect()
    if (rect.height < 16 || rect.width < 16) return null
    return {
      left: rect.left - navRect.left,
      top: rect.top - navRect.top + nav.scrollTop,
      width: rect.width,
      height: rect.height,
    }
  }, [])

  const captureActivePillRect = useCallback(() => {
    const measured = measureActivePillRect()
    if (measured) {
      prevPillRectRef.current = measured
      lastKnownPillRectRef.current = measured
    }
  }, [measureActivePillRect])

  useEffect(() => {
    const nav = adminNavRef.current
    if (!nav) return
    const syncRect = () => {
      const measured = measureActivePillRect()
      if (measured) lastKnownPillRectRef.current = measured
    }
    syncRect()
    const sider = nav.closest('aside')
    nav.addEventListener('transitionend', syncRect)
    sider?.addEventListener('transitionend', syncRect)
    return () => {
      nav.removeEventListener('transitionend', syncRect)
      sider?.removeEventListener('transitionend', syncRect)
    }
  }, [sidebarVisible, openGroups, hoveredGroup, measureActivePillRect])

  useLayoutEffect(() => {
    if (flipRafRef.current !== null) {
      window.cancelAnimationFrame(flipRafRef.current)
      flipRafRef.current = null
    }

    const prevRect = prevPillRectRef.current ?? lastKnownPillRectRef.current
    prevPillRectRef.current = null

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const settled = measureActivePillRect()
      if (settled) lastKnownPillRectRef.current = settled
      return
    }

    const startFlip = (attemptsRemaining: number) => {
      const pill = activePillRef.current
      const nextRect = measureActivePillRect()
      if (!pill || !nextRect) {
        if (attemptsRemaining > 0) {
          flipRafRef.current = window.requestAnimationFrame(() => startFlip(attemptsRemaining - 1))
        }
        return
      }

      lastKnownPillRectRef.current = nextRect
      if (!prevRect) return

      const dx = prevRect.left - nextRect.left
      const dy = prevRect.top - nextRect.top
      const sx = prevRect.width / nextRect.width
      const sy = prevRect.height / nextRect.height
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.02) return

      activeAnimationRef.current?.cancel()
      activeAnimationRef.current = pill.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
        ],
        {
          duration: SIDEBAR_TRANSITION_MS,
          easing: SIDEBAR_TRANSITION_EASING,
        },
      )
    }

    startFlip(4)

    return () => {
      if (flipRafRef.current !== null) {
        window.cancelAnimationFrame(flipRafRef.current)
        flipRafRef.current = null
      }
    }
  }, [location.pathname, location.search, measureActivePillRect])

  const clearHoverTimer = () => {
    if (closeHoverTimerRef.current !== null) {
      window.clearTimeout(closeHoverTimerRef.current)
      closeHoverTimerRef.current = null
    }
  }

  const handleEdgeEnter = () => {
    if (isMobile) return
    clearHoverTimer()
    setHoverOpen(true)
  }

  const handleSidebarLeave = () => {
    if (isMobile || pinnedOpen) return
    clearHoverTimer()
    closeHoverTimerRef.current = window.setTimeout(() => {
      setHoverOpen(false)
      setHoveredGroup(null)
    }, 220)
  }

  useEffect(() => {
    return () => clearHoverTimer()
  }, [])

  useEffect(() => {
    const group = navigation.find((g) =>
      g.children?.some((c) => location.pathname === c.path || location.pathname.startsWith(`${c.path}/`)),
    )
    if (group) setOpenGroups((prev) => ({ ...prev, [group.key]: true }))
  }, [location.pathname])

  const togglePinnedSidebar = () => {
    const next = !pinnedOpen
    setPinnedOpen(next)
    setHoverOpen(false)
    localStorage.setItem('bm_sidebar_pinned', next ? 'true' : 'false')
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
        markBypassIntroOnce()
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

  const isPathActive = useCallback(
    (itemPath: string) => {
      const allPaths = [
        ...navigation.flatMap((group) =>
          group.children ? group.children.map((child) => child.path) : group.path ? [group.path] : [],
        ),
        ...systemNavigation.map((item) => item.path),
      ]
      const best = allPaths
        .filter((path) => location.pathname === path || location.pathname.startsWith(`${path}/`))
        .sort((a, b) => b.length - a.length)[0]
      if (itemPath === '/admin/buildings') {
        return (
          best === itemPath ||
          location.pathname.startsWith('/admin/apartments') ||
          location.pathname.startsWith('/admin/floors')
        )
      }
      return best === itemPath
    },
    [location.pathname],
  )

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
    <div style={{ width: 330, maxHeight: 360, overflowY: 'auto' }} className="bm-panel" onClick={(e) => e.stopPropagation()}>
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--bm-border)', fontWeight: 600, fontSize: 12 }}>Thông báo mới nhất</div>
      {(announcements ?? []).slice(0, 5).map((item) => (
        <div key={item.id} className="bm-notification-item" style={{ padding: '10px 14px', cursor: 'pointer' }} onClick={() => { setNotificationsOpen(false); navigate('/admin/announcements') }}>
          <div style={{ fontSize: 11.5, fontWeight: 600 }}>{item.title}</div>
          <div style={{ fontSize: 10, color: '#35B98B', marginTop: 2 }}>{dateTime(item.publishedAt)}</div>
        </div>
      ))}
      {!announcements?.length ? <div style={{ padding: 24, textAlign: 'center', color: '#35B98B', fontSize: 11 }}>Chưa có thông báo</div> : null}
      <div style={{ padding: '8px 14px', textAlign: 'center', borderTop: '1px solid var(--bm-border)' }}>
        <Button type="link" size="small" onClick={() => { setNotificationsOpen(false); navigate('/admin/announcements') }}>
          Xem tất cả thông báo
        </Button>
      </div>
    </div>
  )

  const renderNavItem = (item: { key: string; label: string; path: string; roles: string[]; icon?: string }) => {
    if (!user || !item.roles.includes(user.role)) return null
    const active = isPathActive(item.path)
    const link = (
      <Link
        key={item.key}
        to={item.path}
        className={`bm-nav-link ${active ? 'active' : ''}`}
        onClick={() => {
          captureActivePillRect()
          setMobileOpen(false)
          if (!pinnedOpen) setHoverOpen(false)
        }}
      >
        {active ? <span ref={activePillRef} className="bm-nav-active-bg" aria-hidden="true" /> : null}
        {item.icon ? <span className="bm-nav-icon">{iconMap[item.icon]}</span> : null}
        <span className="bm-nav-label">{item.label}</span>
      </Link>
    )
    return sidebarCollapsed ? (
      <Tooltip key={item.key} title={item.label} placement="right">
        {link}
      </Tooltip>
    ) : (
      link
    )
  }

  const renderSidebar = () => (
    <aside
      className={`bm-sider ${sidebarVisible ? 'sider-open' : 'sider-collapsed'} ${pinnedOpen && !isMobile ? 'sider-pinned' : ''} ${isMobile && mobileOpen ? 'mobile-open' : ''}`}
      onMouseEnter={handleEdgeEnter}
      onMouseLeave={handleSidebarLeave}
    >
      <div
        className="bm-brand"
        onClick={() => navigate('/')}
        role="button"
        tabIndex={0}
        title="Trang chủ Blue Moon"
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/')}
      >
        <span className="bm-brand-mark">
          <BrandLogoIcon size={22} />
        </span>
        <div className="bm-brand-text">
          <div className="bm-brand-name">Blue <span>Moon</span></div>
          <div className="bm-brand-sub">Apartment Management</div>
        </div>
      </div>
      <nav ref={adminNavRef} className="bm-nav" id="tour-nav">
        {!sidebarCollapsed ? (
          <div className="bm-nav-section">Main menu</div>
        ) : (
          <div className="bm-nav-divider" aria-hidden="true" />
        )}
        {navigation.map((group) => {
          if (!user || !group.roles.includes(user.role)) return null
          if (group.children) {
            const visible = group.children.filter((c) => user && c.roles.includes(user.role))
            if (!visible.length) return null
            const groupActive = visible.some((child) => isPathActive(child.path))
            const isOpen = !sidebarCollapsed && Boolean(openGroups[group.key] || hoveredGroup === group.key)
            const groupHead = (
              <button
                type="button"
                className={`bm-nav-group-head${sidebarCollapsed && groupActive ? ' active' : ''}`}
                onClick={() => {
                  if (sidebarCollapsed) {
                    const firstPath = visible[0]?.path
                    if (firstPath) {
                      captureActivePillRect()
                      navigate(firstPath)
                    }
                    return
                  }
                  setOpenGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                }}
              >
                {sidebarCollapsed && groupActive ? (
                  <span ref={activePillRef} className="bm-nav-active-bg" aria-hidden="true" />
                ) : null}
                <span className="bm-nav-icon" style={{ color: groupActive ? 'var(--bm-primary)' : undefined }}>
                  {iconMap[group.icon ?? '']}
                </span>
                <span
                  className="bm-nav-label"
                  style={{
                    color: groupActive ? 'var(--bm-primary)' : undefined,
                    fontWeight: groupActive ? 650 : 500,
                  }}
                >
                  {group.label}
                </span>
                <span className={`bm-nav-arrow ${isOpen ? 'open' : ''}`}>
                  <CaretRightOutlined />
                </span>
              </button>
            )
            return (
              <div
                className="bm-nav-group"
                key={group.key}
                onMouseEnter={() => {
                  if (!sidebarCollapsed) setHoveredGroup(group.key)
                }}
                onMouseLeave={() =>
                  setHoveredGroup((prev) => (prev === group.key ? null : prev))
                }
              >
                {sidebarCollapsed ? (
                  <Tooltip title={group.label} placement="right">
                    {groupHead}
                  </Tooltip>
                ) : (
                  groupHead
                )}
                <div className={`bm-subnav ${isOpen ? 'open' : ''}`}>
                  <div className="bm-subnav-inner">
                    {visible.map((child) => renderNavItem(child))}
                  </div>
                </div>
              </div>
            )
          }
          return renderNavItem(group as { key: string; label: string; path: string; roles: string[]; icon?: string })
        })}
        {systemNavigation.some((item) => user && item.roles.includes(user.role)) ? (
          <>
            {!sidebarCollapsed ? (
              <div className="bm-nav-section" style={{ marginTop: 10 }}>System</div>
            ) : (
              <div className="bm-nav-divider" aria-hidden="true" />
            )}
            {systemNavigation.map((item) => renderNavItem(item))}
          </>
        ) : null}
      </nav>
      <div className="bm-sidebar-footer">
        {sidebarCollapsed ? (
          <Tooltip title="Cần hỗ trợ? Hotline 1900 6868 · support@bluemoon.vn" placement="right">
            <div className="bm-sidebar-card is-compact">
              <QuestionCircleOutlined />
            </div>
          </Tooltip>
        ) : (
          <div className="bm-sidebar-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
              <QuestionCircleOutlined /> Cần hỗ trợ?
            </div>
            <p>Hotline 1900 6868 · support@bluemoon.vn</p>
          </div>
        )}
      </div>
    </aside>
  )

  return (
    <div className="bm-shell">
      {renderSidebar()}
      {isMobile && mobileOpen ? (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(23, 32, 51,.35)', zIndex: 90 }}
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className={`bm-main ${!isMobile ? (pinnedOpen ? 'with-sider' : 'with-sider-collapsed') : ''}`}>
        <header className="bm-header">
          <button
            type="button"
            className="bm-icon-btn"
            onClick={() => (isMobile ? setMobileOpen((v) => !v) : togglePinnedSidebar())}
            aria-label={isMobile ? (mobileOpen ? 'Đóng menu chính' : 'Mở menu chính') : pinnedOpen ? 'Thu gọn menu sang icon' : 'Mở rộng menu chính'}
            title={pinnedOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
          >
            {pinnedOpen && !isMobile ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />}
          </button>
          <div className="bm-breadcrumb">
            <div className="bm-breadcrumb-title">{title}</div>
            <div className="bm-breadcrumb-path">Blue Moon / {title}</div>
          </div>
          <div className="bm-header-actions">
            <LanguageToggle />
            <Dropdown
              open={notificationsOpen}
              onOpenChange={setNotificationsOpen}
              trigger={['click']}
              popupRender={() => notificationMenu}
            >
              <button type="button" className="bm-icon-btn" id="tour-notifications" aria-label="Thông báo">
                <Badge dot color="#FF5C34" offset={[-2, 2]}>
                  <BellOutlined style={{ color: '#FF5C34' }} />
                </Badge>
              </button>
            </Dropdown>
            <Tooltip title={lightsOn ? 'Tắt đèn (Chế độ tối)' : 'Bật đèn (Chế độ sáng)'}>
              <button
                type="button"
                className="bm-icon-btn"
                id="tour-lights"
                onClick={toggleLights}
                aria-label={lightsOn ? 'Tắt đèn (Chế độ tối)' : 'Bật đèn (Chế độ sáng)'}
              >
                {lightsOn ? <BulbFilled style={{ color: '#FF5C34' }} /> : <BulbOutlined style={{ color: '#E9F056' }} />}
              </button>
            </Tooltip>
            <Dropdown menu={{ items: userMenu, onClick: ({ key }) => {
              if (key === 'profile') navigate('/profile')
              if (key === 'password') { passwordForm.resetFields(); setPasswordOpen(true) }
              if (key === 'logout') handleLogout()
            } }} trigger={['click']}>
              <div className="bm-header-user" id="tour-profile">
                <Avatar size={34} style={{ background: '#351E28', color: '#E9F056', fontSize: 12, fontWeight: 700 }}>{fullNameInitials(user?.fullName)}</Avatar>
                <div style={{ minWidth: 0 }}>
                  <div className="bm-header-user-name">{user?.fullName}</div>
                  <div className="bm-header-user-role">{roleLabels[user?.role ?? ''] ?? user?.role}</div>
                </div>
                <DownOutlined style={{ fontSize: 9, color: '#FF5C34' }} />
              </div>
            </Dropdown>
          </div>
        </header>
        <main className="bm-content">
          <AdminRouteTransition />
        </main>
      </div>

      <Modal open={passwordOpen} title="Đổi mật khẩu" onCancel={() => setPasswordOpen(false)} onOk={submitPassword} okText="Cập nhật" cancelText="Hủy" confirmLoading={passwordLoading} destroyOnHidden>
        <Form form={passwordForm} layout="vertical">
          <Form.Item name="oldPassword" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại' }]}><Input.Password /></Form.Item>
          <Form.Item name="newPassword" label="Mật khẩu mới" rules={[{ required: true, min: 6, message: 'Tối thiểu 6 ký tự' }]}><Input.Password /></Form.Item>
          <Form.Item name="confirmPassword" label="Nhập lại mật khẩu mới" rules={[{ required: true, message: 'Nhập lại mật khẩu' }]}><Input.Password /></Form.Item>
        </Form>
      </Modal>

      <OnboardingTour />
      <AssistantWidget />
    </div>
  )
}
