import type { Role } from '../types'

export const STAFF_ROLES: Role[] = ['ADMIN', 'ACCOUNTANT']

export const HOME_BY_ROLE: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  ACCOUNTANT: '/admin/finance/fee-types',
  RESIDENT: '/resident/home',
}

const pageRoles: { match: (path: string) => boolean; roles: Role[] }[] = [
  { match: (p) => p === '/admin/dashboard', roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/admin/buildings'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/floors'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/apartments'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/households'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/residents'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/resident-records'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/finance') || p.startsWith('/admin/invoices') || p.startsWith('/admin/payments') || p.startsWith('/admin/debts'), roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/admin/meters') || p.startsWith('/admin/meter-readings'), roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/admin/vehicles') || p.startsWith('/admin/vehicle-registrations'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/access-cards') || p.startsWith('/admin/card-assignments'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/maintenance'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/announcements'), roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/admin/reports'), roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/admin/users'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/audit-logs'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/profile'), roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/resident'), roles: ['RESIDENT'] },
]

export const canAccess = (role: Role | undefined, path: string) => {
  if (!role) return false
  const entry = pageRoles.find((item) => item.match(path))
  if (!entry) return true
  return entry.roles.includes(role)
}

export interface NavItem {
  key: string
  label: string
  path: string
  icon?: string
  roles: Role[]
}

export interface NavGroup {
  key: string
  label: string
  icon?: string
  roles: Role[]
  path?: string
  children?: NavItem[]
}

export const navigation: NavGroup[] = [
  { key: 'overview', label: 'Tổng quan', icon: 'dashboard', path: '/admin/dashboard', roles: STAFF_ROLES },
  {
    key: 'property',
    label: 'Quản lý mặt bằng',
    icon: 'building',
    roles: ['ADMIN'],
    children: [
      { key: 'buildings', label: 'Tòa nhà', path: '/admin/buildings', roles: ['ADMIN'] },
      { key: 'floors', label: 'Tầng', path: '/admin/floors', roles: ['ADMIN'] },
      { key: 'apartments', label: 'Căn hộ', path: '/admin/apartments', roles: ['ADMIN'] },
    ],
  },
  {
    key: 'residents',
    label: 'Quản lý cư dân',
    icon: 'team',
    roles: ['ADMIN'],
    children: [
      { key: 'households', label: 'Hộ gia đình', path: '/admin/households', roles: ['ADMIN'] },
      { key: 'resident-list', label: 'Cư dân', path: '/admin/residents', roles: ['ADMIN'] },
      { key: 'resident-records', label: 'Hồ sơ cư trú', path: '/admin/resident-records', roles: ['ADMIN'] },
    ],
  },
  {
    key: 'finance',
    label: 'Tài chính',
    icon: 'wallet',
    roles: STAFF_ROLES,
    children: [
      { key: 'fee-types', label: 'Danh mục phí', path: '/admin/finance/fee-types', roles: STAFF_ROLES },
      { key: 'billing-periods', label: 'Kỳ thanh toán', path: '/admin/finance/billing-periods', roles: STAFF_ROLES },
      { key: 'meters', label: 'Công tơ', path: '/admin/meters', roles: STAFF_ROLES },
      { key: 'meter-readings', label: 'Chỉ số điện nước', path: '/admin/meter-readings', roles: STAFF_ROLES },
      { key: 'invoices', label: 'Hóa đơn', path: '/admin/finance/invoices', roles: STAFF_ROLES },
      { key: 'payments', label: 'Thanh toán', path: '/admin/finance/payments', roles: STAFF_ROLES },
      { key: 'debts', label: 'Công nợ', path: '/admin/finance/debts', roles: STAFF_ROLES },
    ],
  },
  {
    key: 'operations',
    label: 'Vận hành',
    icon: 'tool',
    roles: ['ADMIN'],
    children: [
      { key: 'vehicles', label: 'Phương tiện', path: '/admin/vehicles', roles: ['ADMIN'] },
      { key: 'vehicle-registrations', label: 'Đăng ký xe', path: '/admin/vehicle-registrations', roles: ['ADMIN'] },
      { key: 'access-cards', label: 'Thẻ', path: '/admin/access-cards', roles: ['ADMIN'] },
      { key: 'card-assignments', label: 'Phân thẻ', path: '/admin/card-assignments', roles: ['ADMIN'] },
      { key: 'maintenance', label: 'Bảo trì', path: '/admin/maintenance', roles: ['ADMIN'] },
    ],
  },
  { key: 'announcements', label: 'Thông báo', icon: 'bell', path: '/admin/announcements', roles: STAFF_ROLES },
  { key: 'reports', label: 'Báo cáo', icon: 'chart', path: '/admin/reports', roles: STAFF_ROLES },
]

export const systemNavigation: NavItem[] = [
  { key: 'users', label: 'Tài khoản', path: '/admin/users', icon: 'user', roles: ['ADMIN'] },
  { key: 'audit', label: 'Nhật ký', path: '/admin/audit-logs', icon: 'audit', roles: ['ADMIN'] },
]

export const routeTitles: Record<string, string> = {
  '/admin/dashboard': 'Tổng quan',
  '/admin/buildings': 'Tòa nhà',
  '/admin/floors': 'Tầng',
  '/admin/apartments': 'Căn hộ',
  '/admin/households': 'Hộ gia đình',
  '/admin/residents': 'Cư dân',
  '/admin/resident-records': 'Hồ sơ cư trú',
  '/admin/finance/fee-types': 'Danh mục phí',
  '/admin/finance/billing-periods': 'Kỳ thanh toán',
  '/admin/finance/invoices': 'Hóa đơn',
  '/admin/finance/payments': 'Thanh toán',
  '/admin/finance/debts': 'Công nợ',
  '/admin/meters': 'Công tơ',
  '/admin/meter-readings': 'Chỉ số điện nước',
  '/admin/vehicles': 'Phương tiện',
  '/admin/vehicle-registrations': 'Đăng ký xe',
  '/admin/access-cards': 'Thẻ',
  '/admin/card-assignments': 'Phân thẻ',
  '/admin/maintenance': 'Bảo trì',
  '/admin/announcements': 'Thông báo',
  '/admin/reports': 'Báo cáo',
  '/admin/users': 'Tài khoản',
  '/admin/audit-logs': 'Nhật ký',
  '/profile': 'Hồ sơ cá nhân',
  '/resident/home': 'Trang chủ cư dân',
  '/resident/apartments': 'Căn hộ của tôi',
  '/resident/invoices': 'Hóa đơn và thanh toán',
  '/resident/payments': 'Lịch sử thanh toán',
  '/resident/maintenance': 'Phản ánh và yêu cầu',
  '/resident/announcements': 'Thông báo',
  '/resident/vehicles': 'Phương tiện',
  '/resident/cards': 'Thẻ của tôi',
  '/resident/profile': 'Hồ sơ cá nhân',
}
