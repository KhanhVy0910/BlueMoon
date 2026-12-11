import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { App as AntApp, Avatar, Badge, Button, Drawer, Dropdown, type MenuProps } from 'antd'
import { BellOutlined, DownOutlined, LogoutOutlined, MenuOutlined, UserOutlined } from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { dateTime, fullNameInitials, roleLabels } from '../lib/format'
import { useFetch } from '../lib/hooks'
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
  const navigate = useNavigate()
  const location = useLocation()
  const { modal } = AntApp.useApp()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const { data } = useFetch<ResidentHome>('/resident/home')
  const { data: announcements } = useFetch<Announcement[]>('/resident/announcements')

  useEffect(() => {
    setMobileOpen(false)
    setNotificationOpen(false)
  }, [location.pathname])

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

  const userMenu: MenuProps['items'] = [
    { key: 'profile', label: 'Hồ sơ cá nhân', icon: <UserOutlined /> },
    { type: 'divider' },
    { key: 'logout', label: 'Đăng xuất', icon: <LogoutOutlined />, danger: true },
  ]

  const notificationMenu = (
    <div style={{ width: 320, maxHeight: 360, overflowY: 'auto' }} className="bm-panel">
      <div style={{ padding: '12px 14px', borderBottom: '1px solid #f0f1f4', fontWeight: 650, fontSize: 12 }}>Thông báo dành cho bạn</div>
      {(announcements ?? []).slice(0, 5).map((item) => (
        <div key={item.id} className="bm-notification-item" style={{ padding: '10px 14px', cursor: 'pointer' }} onClick={() => { setNotificationOpen(false); navigate('/resident/announcements') }}>
          <div style={{ fontSize: 11.5, fontWeight: 600 }}>{item.title}</div>
          <div style={{ fontSize: 10, color: '#7C8492', marginTop: 2 }}>{dateTime(item.publishedAt)}</div>
        </div>
      ))}
      {!announcements?.length ? <div style={{ padding: 24, textAlign: 'center', color: '#7C8492', fontSize: 11 }}>Chưa có thông báo</div> : null}
    </div>
  )

  return (
    <div className="bm-resident-shell">
      <header className="bm-resident-header">
        <div className="bm-resident-header-inner">
          <div className="bm-brand" style={{ height: 'auto', border: 0, padding: 0, minHeight: 0 }} onClick={() => navigate('/resident/home')} role="button" tabIndex={0}>
            <span className="bm-brand-mark"><span style={{ fontSize: 20, lineHeight: 1 }}>◑</span></span>
            <div>
              <div className="bm-brand-name">Blue <span>Moon</span></div>
              <div className="bm-brand-sub">Resident Portal</div>
            </div>
          </div>

          <nav className="bm-resident-nav">
            {items.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>{item.label}</NavLink>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
            <button type="button" className="bm-icon-btn" onClick={() => setMobileOpen((v) => !v)} aria-label="Mở menu">
              <MenuOutlined />
            </button>
            <Dropdown open={notificationOpen} onOpenChange={setNotificationOpen} trigger={['click']} popupRender={() => notificationMenu}>
              <button type="button" className="bm-icon-btn" aria-label="Thông báo">
                <Badge count={data?.unreadAnnouncements ?? 0} size="small" offset={[-2, 2]}><BellOutlined /></Badge>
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

      <main className="bm-resident-content"><Outlet /></main>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title="Blue Moon" placement="left" size={270}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={() => setMobileOpen(false)}
              style={({ isActive }) => ({ padding: '10px 12px', borderRadius: 8, fontSize: 13, color: isActive ? '#E85D2A' : '#5D6573', background: isActive ? '#FFF0E9' : 'transparent', fontWeight: isActive ? 650 : 500, textDecoration: 'none' })}>
              {item.label}
            </NavLink>
          ))}
        </div>
        <div style={{ marginTop: 20 }}><Button danger block onClick={handleLogout}>Đăng xuất</Button></div>
      </Drawer>
    </div>
  )
}
