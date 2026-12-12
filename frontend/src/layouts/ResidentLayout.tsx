import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { App as AntApp, Avatar, Badge, Button, Drawer, Dropdown, Tooltip, type MenuProps } from 'antd'
import {
  BellOutlined,
  BulbFilled,
  BulbOutlined,
  DoubleLeftOutlined,
  DoubleRightOutlined,
  DownOutlined,
  LogoutOutlined,
  MenuOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { dateTime, fullNameInitials, roleLabels } from '../lib/format'
import { markBypassIntroOnce } from '../lib/introFlow'
import { useLightTheme } from '../lib/lightTheme'
import { useFetch } from '../lib/hooks'
import {
  ResidentRouteTransition,
  TRANSITION_DURATION_MS,
  TRANSITION_EASING,
} from '../components/ResidentRouteTransition'
import type { Announcement, ResidentHome } from '../types'

const items = [
  { to: '/resident/home', label: 'Trang chủ' },
  { to: '/resident/apartments', label: 'Căn hộ của tôi' },
  { to: '/resident/invoices', label: 'Hóa đơn' },
  { to: '/resident/payments', label: 'Thanh toán' },
  { to: '/resident/maintenance', label: 'Phản ánh' },
  { to: '/resident/announcements', label: 'Thông báo' },
  { to: '/resident/vehicles', label: 'Phương tiện' },
  { to: '/resident/cards', label: 'Thẻ của tôi' },
  { to: '/resident/profile', label: 'Hồ sơ' },
]

export function ResidentLayout() {
  const { user, logout } = useAuth()
  const { lightsOn, toggleLights } = useLightTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const { modal } = AntApp.useApp()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [navOverflow, setNavOverflow] = useState({ left: false, right: false })
  const [navIndicator, setNavIndicator] = useState({ left: 0, width: 0, ready: false })
  const navRef = useRef<HTMLElement | null>(null)
  const drawerNavRef = useRef<HTMLDivElement | null>(null)
  const drawerPillRef = useRef<HTMLSpanElement | null>(null)
  const prevDrawerTopRef = useRef<number | null>(null)
  const drawerAnimRef = useRef<Animation | null>(null)
  const { data } = useFetch<ResidentHome>('/resident/home')
  const { data: announcements } = useFetch<Announcement[]>('/resident/announcements')

  const updateNavOverflow = useCallback(() => {
    const el = navRef.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setNavOverflow((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
  }, [])

  const updateNavIndicator = useCallback(() => {
    const nav = navRef.current
    if (!nav) return
    const activeEl = nav.querySelector('a.active')
    if (activeEl instanceof HTMLElement) {
      const nextLeft = activeEl.offsetLeft
      const nextWidth = activeEl.offsetWidth
      setNavIndicator((prev) =>
        prev.left === nextLeft && prev.width === nextWidth && prev.ready
          ? prev
          : { left: nextLeft, width: nextWidth, ready: true },
      )
    } else {
      setNavIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev))
    }
  }, [])

  useLayoutEffect(() => {
    updateNavIndicator()

    const prevTop = prevDrawerTopRef.current
    prevDrawerTopRef.current = null
    const drawerNav = drawerNavRef.current
    const drawerPill = drawerPillRef.current
    if (prevTop === null || !drawerNav || !drawerPill) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const nextTop = drawerPill.getBoundingClientRect().top - drawerNav.getBoundingClientRect().top
    const dy = prevTop - nextTop
    if (Math.abs(dy) < 1) return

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
  }, [location.pathname, updateNavIndicator])

  useEffect(() => {
    setMobileOpen(false)
    setNotificationOpen(false)
    const activeEl = navRef.current?.querySelector('a.active')
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })
    }
    const raf = window.requestAnimationFrame(() => {
      updateNavOverflow()
      updateNavIndicator()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [location.pathname, updateNavOverflow, updateNavIndicator])

  useEffect(() => {
    updateNavOverflow()
    updateNavIndicator()
    const el = navRef.current
    const handleSync = () => {
      updateNavOverflow()
      updateNavIndicator()
    }
    const observer =
      typeof ResizeObserver !== 'undefined' && el
        ? new ResizeObserver(handleSync)
        : null
    if (observer && el) observer.observe(el)
    window.addEventListener('resize', handleSync)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', handleSync)
    }
  }, [updateNavOverflow, updateNavIndicator])

  const scrollNavBy = (delta: number) => {
    navRef.current?.scrollBy({ left: delta, behavior: 'smooth' })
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
    <div style={{ width: 320, maxHeight: 360, overflowY: 'auto' }} className="bm-panel">
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--bm-border)', fontWeight: 650, fontSize: 12 }}>Thông báo dành cho bạn</div>
      {(announcements ?? []).slice(0, 5).map((item) => (
        <div key={item.id} className="bm-notification-item" style={{ padding: '10px 14px', cursor: 'pointer' }} onClick={() => { setNotificationOpen(false); navigate('/resident/announcements') }}>
          <div style={{ fontSize: 11.5, fontWeight: 600 }}>{item.title}</div>
          <div style={{ fontSize: 10, color: '#7C8492', marginTop: 2 }}>{dateTime(item.publishedAt)}</div>
        </div>
      ))}
      {!announcements?.length ? <div style={{ padding: 24, textAlign: 'center', color: '#7C8492', fontSize: 11 }}>Chưa có thông báo</div> : null}
      <div style={{ padding: '8px 14px', textAlign: 'center', borderTop: '1px solid var(--bm-border)' }}>
        <Button type="link" size="small" onClick={() => { setNotificationOpen(false); navigate('/resident/announcements') }}>
          Xem tất cả
        </Button>
      </div>
    </div>
  )

  return (
    <div className="bm-resident-shell">
      <header className="bm-resident-header">
        <div className="bm-resident-header-inner">
          <div
            className="bm-brand"
            style={{ height: 'auto', border: 0, padding: 0, minHeight: 0 }}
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
              <div className="bm-brand-sub">Resident Portal</div>
            </div>
          </div>

          <div
            className={`bm-resident-nav-wrap${navOverflow.left ? ' has-left' : ''}${navOverflow.right ? ' has-right' : ''}`}
          >
            {navOverflow.left ? (
              <button
                type="button"
                className="bm-resident-nav-arrow bm-resident-nav-arrow--left"
                onClick={() => scrollNavBy(-240)}
                aria-label="Cuộn menu sang trái"
                title="Xem các mục trước"
              >
                <DoubleLeftOutlined />
              </button>
            ) : null}

            <nav
              ref={navRef}
              className="bm-resident-nav"
              id="tour-resident-nav"
              onScroll={updateNavOverflow}
            >
              <span
                className="bm-resident-nav-indicator"
                aria-hidden="true"
                style={{
                  width: navIndicator.width,
                  transform: `translate3d(${navIndicator.left}px, 0, 0)`,
                  opacity: navIndicator.ready ? 1 : 0,
                }}
              />
              {items.map((item) => (
                <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {navOverflow.right ? (
              <button
                type="button"
                className="bm-resident-nav-arrow bm-resident-nav-arrow--right"
                onClick={() => scrollNavBy(240)}
                aria-label="Cuộn menu sang phải"
                title="Xem thêm các mục khác"
              >
                <DoubleRightOutlined />
              </button>
            ) : null}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
            <button
              type="button"
              className="bm-icon-btn bm-mobile-only"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label="Mở menu"
              id="resident-mobile-menu"
            >
              <MenuOutlined />
            </button>
            <Tooltip title={lightsOn ? 'Tắt đèn (Chế độ tối)' : 'Bật đèn (Chế độ sáng)'}>
              <button
                type="button"
                className="bm-icon-btn"
                onClick={toggleLights}
                aria-label={lightsOn ? 'Tắt đèn (Chế độ tối)' : 'Bật đèn (Chế độ sáng)'}
              >
                {lightsOn ? <BulbFilled /> : <BulbOutlined style={{ color: '#F46B35' }} />}
              </button>
            </Tooltip>
            <Dropdown
              open={notificationOpen}
              onOpenChange={setNotificationOpen}
              trigger={['click']}
              popupRender={() => notificationMenu}
            >
              <button type="button" className="bm-icon-btn" id="tour-notifications" aria-label="Thông báo">
                <Badge count={data?.unreadAnnouncements ?? 0} size="small" offset={[-2, 2]}>
                  <BellOutlined style={{ color: '#F46B35' }} />
                </Badge>
              </button>
            </Dropdown>
            <Dropdown menu={{ items: userMenu, onClick: ({ key }) => { if (key === 'profile') navigate('/resident/profile'); if (key === 'logout') handleLogout() } }} trigger={['click']}>
              <div className="bm-header-user">
                <Avatar size={34} style={{ background: 'linear-gradient(145deg,#0F5964,#147886)', fontSize: 12, fontWeight: 700 }}>{fullNameInitials(user?.fullName)}</Avatar>
                <div>
                  <div className="bm-header-user-name">{user?.fullName}</div>
                  <div className="bm-header-user-role">{data?.apartments?.[0]?.apartmentCode ? `Căn hộ ${data.apartments[0].apartmentCode}` : roleLabels.RESIDENT}</div>
                </div>
                <DownOutlined style={{ fontSize: 9, color: '#8A919E' }} />
              </div>
            </Dropdown>
          </div>
        </div>
      </header>

      <main className="bm-resident-content"><ResidentRouteTransition /></main>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title="Blue Moon" placement="left" size={270}>
        <div ref={drawerNavRef} className="bm-resident-drawer-nav">
          {items.map((item) => (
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
              className={({ isActive }) => `bm-resident-drawer-link${isActive ? ' active' : ''}`}
            >
              {({ isActive }) => (
                <>
                  {isActive ? <span ref={drawerPillRef} className="bm-nav-active-bg" aria-hidden="true" /> : null}
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
        <div style={{ marginTop: 20 }}><Button danger block onClick={handleLogout}>Đăng xuất</Button></div>
      </Drawer>
    </div>
  )
}
