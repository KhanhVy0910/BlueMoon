import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { App as AntApp, Avatar, Badge, Button, Drawer, Dropdown, Tooltip, type MenuProps } from 'antd'
import {
  ApartmentOutlined,
  BellOutlined,
  BulbFilled,
  BulbOutlined,
  CarOutlined,
  CreditCardOutlined,
  DownOutlined,
  FileTextOutlined,
  HomeOutlined,
  IdcardOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  QuestionCircleOutlined,
  ToolOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { routeTitles } from '../lib/access'
import { dateTime, fullNameInitials, roleLabels } from '../lib/format'
import { markBypassIntroOnce } from '../lib/introFlow'
import { useLightTheme } from '../lib/lightTheme'
import { api } from '../lib/api'
import { useFetch, useIsMobile } from '../lib/hooks'
import {
  ResidentRouteTransition,
  TRANSITION_DURATION_MS,
  TRANSITION_EASING,
} from '../components/ResidentRouteTransition'
import { OnboardingTour } from '../components/OnboardingTour'
import { AssistantWidget } from '../components/AssistantWidget'
import { BrandLogoIcon } from '../components/BrandIcons'
import { LanguageToggle } from '../components/LanguageToggle'
import type { Announcement, ResidentHome, UserNotification } from '../types'

const navSections = [
  {
    key: 'living',
    title: 'Cư trú & Tài chính',
    items: [
      { to: '/resident/home', label: 'Trang chủ', icon: <HomeOutlined /> },
      { to: '/resident/apartments', label: 'Căn hộ của tôi', icon: <ApartmentOutlined /> },
      { to: '/resident/invoices', label: 'Hóa đơn', icon: <FileTextOutlined /> },
      { to: '/resident/payments', label: 'Thanh toán', icon: <CreditCardOutlined /> },
    ],
  },
  {
    key: 'services',
    title: 'Dịch vụ & Cá nhân',
    items: [
      { to: '/resident/maintenance', label: 'Phản ánh', icon: <ToolOutlined /> },
      { to: '/resident/announcements', label: 'Thông báo', icon: <BellOutlined /> },
      { to: '/resident/vehicles', label: 'Phương tiện', icon: <CarOutlined /> },
      { to: '/resident/cards', label: 'Thẻ của tôi', icon: <IdcardOutlined /> },
      { to: '/resident/profile', label: 'Hồ sơ', icon: <UserOutlined /> },
    ],
  },
]

type PillRect = { left: number; top: number; width: number; height: number }

export function ResidentLayout() {
  const { user, logout } = useAuth()
  const { lightsOn, toggleLights } = useLightTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useIsMobile()
  const { modal } = AntApp.useApp()

  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('bm_resident_sidebar_collapsed') === 'true',
  )
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)

  const navRef = useRef<HTMLElement | null>(null)
  const activePillRef = useRef<HTMLSpanElement | null>(null)
  const prevPillRectRef = useRef<PillRect | null>(null)
  const lastKnownPillRectRef = useRef<PillRect | null>(null)
  const activeAnimRef = useRef<Animation | null>(null)
  const flipRafRef = useRef<number | null>(null)

  const drawerNavRef = useRef<HTMLDivElement | null>(null)
  const drawerPillRef = useRef<HTMLSpanElement | null>(null)
  const prevDrawerTopRef = useRef<number | null>(null)
  const drawerAnimRef = useRef<Animation | null>(null)

  const { data } = useFetch<ResidentHome>('/resident/home')
  const { data: announcements } = useFetch<Announcement[]>('/resident/announcements')
  const { data: personalNotifications, reload: reloadNotifications } = useFetch<UserNotification[]>(
    user ? '/resident/notifications' : null,
  )

  const apartments = data?.apartments ?? []
  const livingApartmentCount = apartments.filter((item) => item.isLiving).length
  const unreadAnnouncements = data?.unreadAnnouncements ?? 0
  const unreadPersonal = (personalNotifications ?? []).filter((item) => !item.readAt).length
  const unreadCount = unreadAnnouncements + unreadPersonal

  const markPersonalRead = async (item: UserNotification) => {
    setNotificationOpen(false)
    if (!item.readAt) {
      try {
        await api.patch(`/resident/notifications/${item.id}/read`)
        reloadNotifications()
      } catch {
        // ignore
      }
    }
    if (item.link) navigate(item.link)
    else navigate('/resident/announcements')
  }

  const pageTitle = useMemo(() => {
    const key = Object.keys(routeTitles)
      .filter(
        (p) =>
          p.startsWith('/resident') &&
          (location.pathname === p || location.pathname.startsWith(`${p}/`)),
      )
      .sort((a, b) => b.length - a.length)[0]
    return key ? routeTitles[key] : 'Cổng cư dân'
  }, [location.pathname])

  const measureActivePillRect = useCallback((): PillRect | null => {
    const nav = navRef.current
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
    setMobileOpen(false)
    setNotificationOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const nav = navRef.current
    if (!nav || isMobile) return
    const syncRect = () => {
      const measured = measureActivePillRect()
      if (measured) lastKnownPillRectRef.current = measured
    }
    syncRect()
    const sider = nav.closest('aside')
    sider?.addEventListener('transitionend', syncRect)
    return () => sider?.removeEventListener('transitionend', syncRect)
  }, [collapsed, isMobile, measureActivePillRect])

  useLayoutEffect(() => {
    if (flipRafRef.current !== null) {
      window.cancelAnimationFrame(flipRafRef.current)
      flipRafRef.current = null
    }

    if (!isMobile) {
      const prevRect = prevPillRectRef.current ?? lastKnownPillRectRef.current
      prevPillRectRef.current = null

      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        const settled = measureActivePillRect()
        if (settled) lastKnownPillRectRef.current = settled
      } else {
        const startFlip = (attemptsRemaining: number) => {
          const pill = activePillRef.current
          const nextRect = measureActivePillRect()
          if (!pill || !nextRect) {
            if (attemptsRemaining > 0) {
              flipRafRef.current = window.requestAnimationFrame(() =>
                startFlip(attemptsRemaining - 1),
              )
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

          activeAnimRef.current?.cancel()
          activeAnimRef.current = pill.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
              { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
            ],
            {
              duration: TRANSITION_DURATION_MS,
              easing: TRANSITION_EASING,
            },
          )
        }

        startFlip(4)
      }
    }

    const prevDrawerTop = prevDrawerTopRef.current
    prevDrawerTopRef.current = null
    const drawerNav = drawerNavRef.current
    const drawerPill = drawerPillRef.current
    if (
      prevDrawerTop !== null &&
      drawerNav &&
      drawerPill &&
      !(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      const nextTop =
        drawerPill.getBoundingClientRect().top - drawerNav.getBoundingClientRect().top
      const dy = prevDrawerTop - nextTop
      if (Math.abs(dy) >= 1) {
        drawerAnimRef.current?.cancel()
        drawerAnimRef.current = drawerPill.animate(
          [
            { transform: `translate3d(0, ${dy}px, 0)` },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: TRANSITION_DURATION_MS,
            easing: TRANSITION_EASING,
          },
        )
      }
    }

    return () => {
      if (flipRafRef.current !== null) {
        window.cancelAnimationFrame(flipRafRef.current)
        flipRafRef.current = null
      }
    }
  }, [location.pathname, location.search, isMobile, measureActivePillRect])

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem('bm_resident_sidebar_collapsed', next ? 'true' : 'false')
      return next
    })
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

  const userMenu: MenuProps['items'] = [
    { key: 'profile', label: 'Hồ sơ cá nhân', icon: <UserOutlined /> },
    { type: 'divider' },
    { key: 'logout', label: 'Đăng xuất', icon: <LogoutOutlined />, danger: true },
  ]

  const notificationMenu = (
    <div style={{ width: 340, maxHeight: 400, overflowY: 'auto' }} className="bm-panel">
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--bm-border)',
          fontWeight: 600,
          fontSize: 12,
        }}
      >
        Thông báo dành cho bạn
      </div>
      {personalNotifications?.length ? (
        <>
          <div style={{ padding: '8px 14px 4px', fontSize: 9.5, fontWeight: 700, color: '#35B98B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Thông báo cá nhân
          </div>
          {personalNotifications.slice(0, 5).map((item) => (
            <div
              key={`n-${item.id}`}
              className="bm-notification-item"
              style={{ padding: '10px 14px', cursor: 'pointer', background: item.readAt ? undefined : 'rgba(49, 85, 217, 0.08)' }}
              onClick={() => void markPersonalRead(item)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ fontSize: 11.5, fontWeight: item.readAt ? 500 : 700 }}>{item.title}</div>
                {!item.readAt ? <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#3155D9', flexShrink: 0 }} /> : null}
              </div>
              <div style={{ fontSize: 10.5, color: '#526078', marginTop: 2, lineHeight: 1.45 }}>{item.content}</div>
              <div style={{ fontSize: 10, color: '#35B98B', marginTop: 2 }}>{dateTime(item.createdAt)}</div>
            </div>
          ))}
        </>
      ) : null}
      <div style={{ padding: '8px 14px 4px', fontSize: 9.5, fontWeight: 700, color: '#35B98B', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Thông báo ban quản lý
      </div>
      {(announcements ?? []).slice(0, 5).map((item) => (
        <div
          key={`a-${item.id}`}
          className="bm-notification-item"
          style={{ padding: '10px 14px', cursor: 'pointer' }}
          onClick={() => {
            setNotificationOpen(false)
            navigate('/resident/announcements')
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600 }}>{item.title}</div>
          <div style={{ fontSize: 10, color: '#35B98B', marginTop: 2 }}>
            {dateTime(item.publishedAt)}
          </div>
        </div>
      ))}
      {!announcements?.length && !personalNotifications?.length ? (
        <div style={{ padding: 24, textAlign: 'center', color: '#35B98B', fontSize: 11 }}>
          Chưa có thông báo
        </div>
      ) : null}
      <div
        style={{
          padding: '8px 14px',
          textAlign: 'center',
          borderTop: '1px solid var(--bm-border)',
        }}
      >
        <Button
          type="link"
          size="small"
          onClick={() => {
            setNotificationOpen(false)
            navigate('/resident/announcements')
          }}
        >
          Xem tất cả
        </Button>
      </div>
    </div>
  )

  const apartmentSummaryTitle =
    apartments.length === 0
      ? 'Cổng thông tin cư dân'
      : apartments.length === 1
        ? `Căn hộ ${apartments[0].apartmentCode}`
        : `Căn hộ của tôi (${apartments.length})`
  const apartmentSummaryMeta =
    apartments.length === 0
      ? roleLabels.RESIDENT
      : apartments.length === 1
        ? `${apartments[0].buildingCode ? `Tòa ${apartments[0].buildingCode}` : 'Blue Moon'}${apartments[0].floorNumber ? ` · Tầng ${apartments[0].floorNumber}` : ''}`
        : `${livingApartmentCount} đang ở · ${apartments.length - livingApartmentCount} không ở`

  const renderDesktopNavItem = (item: { to: string; label: string; icon: React.ReactNode }) => {
    const showUnread = item.to === '/resident/announcements' && unreadCount > 0
    const link = (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={captureActivePillRect}
        className={({ isActive }) => `bm-resident-nav-link${isActive ? ' active' : ''}`}
      >
        {({ isActive }) => (
          <>
            {isActive ? (
              <span ref={activePillRef} className="bm-nav-active-bg" aria-hidden="true" />
            ) : null}
            <span className="bm-nav-icon">
              {showUnread && collapsed ? (
                <Badge dot color="#3155D9" offset={[1, 1]}>
                  {item.icon}
                </Badge>
              ) : (
                item.icon
              )}
            </span>
            <span className="bm-nav-label">{item.label}</span>
            {showUnread && !collapsed ? (
              <span className="bm-resident-nav-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
            ) : null}
          </>
        )}
      </NavLink>
    )

    return collapsed ? (
      <Tooltip key={item.to} title={item.label} placement="right">
        {link}
      </Tooltip>
    ) : (
      link
    )
  }

  return (
    <div className="bm-resident-shell">
      {!isMobile ? (
        <aside
          className={`bm-resident-sider${collapsed ? ' is-collapsed' : ''}`}
          aria-label="Điều hướng cư dân"
        >
          <div
            className="bm-brand bm-resident-brand"
            onClick={() => navigate('/')}
            role="button"
            tabIndex={0}
            title="Trang chủ Blue Moon"
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/')}
          >
            <span className="bm-brand-mark">
              <BrandLogoIcon size={22} />
            </span>
            <div className="bm-resident-brand-text">
              <div className="bm-brand-name">
                Blue <span>Moon</span>
              </div>
              <div className="bm-brand-sub">Resident Portal</div>
            </div>
          </div>

          <div className="bm-resident-apt-wrap">
            {collapsed ? (
              <Tooltip
                title={`${apartmentSummaryTitle} · ${apartmentSummaryMeta}`}
                placement="right"
              >
                <div className="bm-resident-apt-card is-compact">
                  <ApartmentOutlined />
                </div>
              </Tooltip>
            ) : (
              <div className="bm-resident-apt-card" id={!isMobile ? 'tour-resident-apt' : undefined}>
                <div className="bm-resident-apt-icon">
                  <ApartmentOutlined />
                </div>
                <div className="bm-resident-apt-info">
                  <div className="bm-resident-apt-code">{apartmentSummaryTitle}</div>
                  <div className="bm-resident-apt-meta">{apartmentSummaryMeta}</div>
                </div>
              </div>
            )}
          </div>

          <nav ref={navRef} className="bm-resident-sider-nav" id="tour-resident-nav">
            {navSections.map((section) => (
              <div key={section.key} className="bm-resident-nav-group">
                {!collapsed ? (
                  <div className="bm-resident-nav-section">{section.title}</div>
                ) : (
                  <div className="bm-resident-nav-divider" aria-hidden="true" />
                )}
                {section.items.map(renderDesktopNavItem)}
              </div>
            ))}
          </nav>

          <div className="bm-sidebar-footer">
            {collapsed ? (
              <Tooltip
                title="Cần hỗ trợ? Hotline 1900 6868 · support@bluemoon.vn"
                placement="right"
              >
                <div className="bm-sidebar-card is-compact">
                  <QuestionCircleOutlined />
                </div>
              </Tooltip>
            ) : (
              <div className="bm-sidebar-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <QuestionCircleOutlined /> Cần hỗ trợ?
                </div>
                <p>Hotline 1900 6868 · support@bluemoon.vn</p>
              </div>
            )}
          </div>
        </aside>
      ) : null}

      <div className={`bm-resident-main${!isMobile && collapsed ? ' sider-collapsed' : ''}`}>
        <header className="bm-resident-header">
          <div className="bm-resident-header-inner">
            <div className="bm-resident-header-left">
              {isMobile ? (
                <button
                  type="button"
                  className="bm-icon-btn"
                  onClick={() => setMobileOpen((value) => !value)}
                  aria-label="Mở menu"
                  id="resident-mobile-menu"
                >
                  <MenuOutlined />
                </button>
              ) : (
                <Tooltip title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}>
                  <button
                    type="button"
                    className="bm-icon-btn"
                    onClick={toggleCollapsed}
                    aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
                  >
                    {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                  </button>
                </Tooltip>
              )}

              <div className="bm-breadcrumb">
                <div className="bm-breadcrumb-title">{pageTitle}</div>
                <div className="bm-breadcrumb-path">Blue Moon · Cổng cư dân / {pageTitle}</div>
              </div>
            </div>

            <div className="bm-header-actions">
              <LanguageToggle />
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

              <Dropdown
                open={notificationOpen}
                onOpenChange={setNotificationOpen}
                trigger={['click']}
                popupRender={() => notificationMenu}
              >
                <button
                  type="button"
                  className="bm-icon-btn"
                  id="tour-notifications"
                  aria-label="Thông báo"
                >
                  <Badge count={unreadCount} size="small" offset={[-2, 2]}>
                    <BellOutlined style={{ color: '#FF5C34' }} />
                  </Badge>
                </button>
              </Dropdown>

              <Dropdown
                menu={{
                  items: userMenu,
                  onClick: ({ key }) => {
                    if (key === 'profile') navigate('/resident/profile')
                    if (key === 'logout') handleLogout()
                  },
                }}
                trigger={['click']}
              >
                <div className="bm-header-user" id="tour-profile">
                  <Avatar
                    size={34}
                    style={{
                      background: '#351E28',
                      color: '#E9F056',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {fullNameInitials(user?.fullName)}
                  </Avatar>
                  <div>
                    <div className="bm-header-user-name">{user?.fullName}</div>
                    <div className="bm-header-user-role">
                      {apartments.length === 1
                        ? `Căn hộ ${apartments[0].apartmentCode}`
                        : apartments.length > 1
                          ? `${apartments.length} căn hộ`
                          : roleLabels.RESIDENT}
                    </div>
                  </div>
                  <DownOutlined style={{ fontSize: 9, color: '#FF5C34' }} />
                </div>
              </Dropdown>
            </div>
          </div>
        </header>

        <main className="bm-resident-content">
          <ResidentRouteTransition />
        </main>
      </div>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="bm-brand-mark" style={{ width: 30, height: 30, fontSize: 16 }}>
              <BrandLogoIcon size={18} />
            </span>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.15 }}>
                Blue <span style={{ color: 'var(--bm-primary)' }}>Moon</span>
              </div>
              <div style={{ fontSize: 10, color: 'var(--bm-muted)', fontWeight: 500 }}>
                Resident Portal
              </div>
            </div>
          </div>
        }
        placement="left"
        size={276}
      >
        <div className="bm-resident-apt-card is-drawer">
          <div className="bm-resident-apt-icon">
            <ApartmentOutlined />
          </div>
          <div className="bm-resident-apt-info">
            <div className="bm-resident-apt-code">{apartmentSummaryTitle}</div>
            <div className="bm-resident-apt-meta">{apartmentSummaryMeta}</div>
          </div>
        </div>

        <div ref={drawerNavRef} className="bm-resident-drawer-nav" id={isMobile ? 'tour-resident-nav' : undefined}>
          {navSections.map((section) => (
            <div key={section.key} className="bm-resident-drawer-group">
              <div className="bm-resident-drawer-section">{section.title}</div>
              {section.items.map((item) => {
                const showUnread = item.to === '/resident/announcements' && unreadCount > 0
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => {
                      if (drawerNavRef.current && drawerPillRef.current) {
                        prevDrawerTopRef.current =
                          drawerPillRef.current.getBoundingClientRect().top -
                          drawerNavRef.current.getBoundingClientRect().top
                      }
                      setMobileOpen(false)
                    }}
                    className={({ isActive }) =>
                      `bm-resident-drawer-link${isActive ? ' active' : ''}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span
                            ref={drawerPillRef}
                            className="bm-nav-active-bg"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span className="bm-resident-drawer-icon">{item.icon}</span>
                        <span style={{ flex: 1 }}>{item.label}</span>
                        {showUnread ? (
                          <span className="bm-resident-nav-badge">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </div>

        <div style={{ marginTop: 20 }}>
          <Button danger block icon={<LogoutOutlined />} onClick={handleLogout}>
            Đăng xuất
          </Button>
        </div>
      </Drawer>

      <OnboardingTour />
      <AssistantWidget />
    </div>
  )
}
