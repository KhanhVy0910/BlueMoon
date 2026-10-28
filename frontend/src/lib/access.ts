import type { Role } from '../types'

export const STAFF_ROLES: Role[] = ['ADMIN', 'MANAGER', 'ACCOUNTANT', 'TECHNICIAN', 'SECURITY']

export const HOME_BY_ROLE: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  MANAGER: '/admin/dashboard',
  ACCOUNTANT: '/admin/finance',
  TECHNICIAN: '/admin/requests',
  SECURITY: '/admin/visitors',
  RESIDENT: '/resident/home',
}

const pageRoles: { match: (path: string) => boolean; roles: Role[] }[] = [
  { match: (p) => p === '/admin/dashboard', roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/admin/buildings'), roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
  { match: (p) => p.startsWith('/admin/floors'), roles: ['ADMIN', 'MANAGER'] },
  {
    match: (p) => p.startsWith('/admin/apartments'),
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT', 'TECHNICIAN'],
  },
  { match: (p) => p.startsWith('/admin/contracts'), roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
  {
    match: (p) => p.startsWith('/admin/residents'),
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT', 'TECHNICIAN'],
  },
  {
    match: (p) => p.startsWith('/admin/finance') || p.startsWith('/admin/invoices') || p.startsWith('/admin/payments'),
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
  },
  { match: (p) => p.startsWith('/admin/requests'), roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] },
  { match: (p) => p.startsWith('/admin/announcements'), roles: [...STAFF_ROLES] },
  { match: (p) => p.startsWith('/admin/feedback'), roles: ['ADMIN', 'MANAGER'] },
  { match: (p) => p.startsWith('/admin/vehicles'), roles: ['ADMIN', 'MANAGER', 'SECURITY'] },
  { match: (p) => p.startsWith('/admin/visitors'), roles: ['ADMIN', 'MANAGER', 'SECURITY'] },
  { match: (p) => p.startsWith('/admin/facilities'), roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] },
  { match: (p) => p.startsWith('/admin/maintenance'), roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] },
  { match: (p) => p.startsWith('/admin/reports'), roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
  { match: (p) => p.startsWith('/admin/users'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/roles'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/audit-logs'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/admin/settings'), roles: ['ADMIN'] },
  { match: (p) => p.startsWith('/profile'), roles: STAFF_ROLES },
  { match: (p) => p.startsWith('/resident'), roles: ['RESIDENT'] },
]

export const canAccess = (role: Role | undefined, path: string) => {
  if (!role) return false
  const entry = pageRoles.find((item) => item.match(path))
  if (!entry) return true
  return entry.roles.includes(role)
}

export const navigation = [
  {
    key: 'overview',
    label: 'Tổng quan',
    icon: 'dashboard',
    path: '/admin/dashboard',
    roles: STAFF_ROLES,
  },
  {
    key: 'property',
    label: 'Quản lý mặt bằng',
    icon: 'building',
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
    children: [
      { key: 'buildings', label: 'Tòa nhà', path: '/admin/buildings', roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
      { key: 'floors', label: 'Tầng', path: '/admin/floors', roles: ['ADMIN', 'MANAGER'] },
      {
        key: 'apartments',
        label: 'Căn hộ',
        path: '/admin/apartments',
        roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT', 'TECHNICIAN'],
      },
      {
        key: 'contracts',
        label: 'Hợp đồng thuê',
        path: '/admin/contracts',
        roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
      },
    ],
  },
  {
    key: 'residents',
    label: 'Quản lý cư dân',
    icon: 'team',
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT', 'TECHNICIAN'],
    children: [
      {
        key: 'resident-list',
        label: 'Danh sách cư dân',
        path: '/admin/residents',
        roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT', 'TECHNICIAN'],
      },
      { key: 'owners', label: 'Chủ sở hữu', path: '/admin/residents?relationship=OWNER', roles: ['ADMIN', 'MANAGER'] },
      { key: 'tenants', label: 'Người thuê', path: '/admin/residents?relationship=TENANT', roles: ['ADMIN', 'MANAGER'] },
      {
        key: 'residence-history',
        label: 'Lịch sử cư trú',
        path: '/admin/residents?status=INACTIVE',
        roles: ['ADMIN', 'MANAGER'],
      },
    ],
  },
  {
    key: 'finance',
    label: 'Tài chính',
    icon: 'wallet',
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
    children: [
      { key: 'finance-overview', label: 'Tổng quan tài chính', path: '/admin/finance', roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
      { key: 'fee-types', label: 'Danh mục phí', path: '/admin/finance/fee-types', roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
      {
        key: 'meter-readings',
        label: 'Chỉ số điện nước',
        path: '/admin/finance/meter-readings',
        roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
      },
      { key: 'invoices', label: 'Hóa đơn', path: '/admin/invoices', roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
      { key: 'payments', label: 'Thanh toán', path: '/admin/payments', roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
      { key: 'debts', label: 'Công nợ', path: '/admin/finance/debts', roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'] },
    ],
  },
  {
    key: 'services',
    label: 'Dịch vụ cư dân',
    icon: 'service',
    roles: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'SECURITY'],
    children: [
      { key: 'requests', label: 'Phản ánh và yêu cầu', path: '/admin/requests', roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'] },
      { key: 'announcements', label: 'Thông báo', path: '/admin/announcements', roles: [...STAFF_ROLES] },
      {
        key: 'visitor-registration',
        label: 'Đăng ký khách',
        path: '/admin/visitors?action=register',
        roles: ['ADMIN', 'MANAGER', 'SECURITY'],
      },
      { key: 'feedback', label: 'Đánh giá dịch vụ', path: '/admin/feedback', roles: ['ADMIN', 'MANAGER'] },
    ],
  },
  {
    key: 'operations',
    label: 'Vận hành',
    icon: 'tool',
    roles: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'SECURITY'],
    children: [
      { key: 'vehicles', label: 'Phương tiện', path: '/admin/vehicles', roles: ['ADMIN', 'MANAGER', 'SECURITY'] },
      { key: 'visitors', label: 'Khách ra vào', path: '/admin/visitors', roles: ['ADMIN', 'MANAGER', 'SECURITY'] },
      {
        key: 'facilities',
        label: 'Tài sản và thiết bị',
        path: '/admin/facilities',
        roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
      },
      {
        key: 'maintenance',
        label: 'Lịch bảo trì',
        path: '/admin/maintenance',
        roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
      },
      {
        key: 'work-log',
        label: 'Nhật ký công việc',
        path: '/admin/maintenance?view=completed',
        roles: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
      },
    ],
  },
  {
    key: 'reports',
    label: 'Báo cáo',
    icon: 'chart',
    path: '/admin/reports',
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
  },
]

export const systemNavigation = [
  { key: 'users', label: 'Tài khoản người dùng', path: '/admin/users', icon: 'user', roles: ['ADMIN'] },
  { key: 'roles', label: 'Vai trò và phân quyền', path: '/admin/roles', icon: 'safety', roles: ['ADMIN'] },
  { key: 'audit', label: 'Nhật ký hoạt động', path: '/admin/audit-logs', icon: 'audit', roles: ['ADMIN'] },
  { key: 'settings', label: 'Cài đặt hệ thống', path: '/admin/settings', icon: 'setting', roles: ['ADMIN'] },
]

export const routeTitles: Record<string, string> = {
  '/admin/dashboard': 'Tổng quan',
  '/admin/buildings': 'Tòa nhà',
  '/admin/floors': 'Tầng',
  '/admin/apartments': 'Căn hộ',
  '/admin/contracts': 'Hợp đồng thuê',
  '/admin/residents': 'Cư dân',
  '/admin/finance': 'Tổng quan tài chính',
  '/admin/finance/fee-types': 'Danh mục phí',
  '/admin/finance/meter-readings': 'Chỉ số điện nước',
  '/admin/finance/debts': 'Công nợ',
  '/admin/invoices': 'Hóa đơn',
  '/admin/payments': 'Thanh toán',
  '/admin/requests': 'Phản ánh và yêu cầu',
  '/admin/announcements': 'Thông báo',
  '/admin/feedback': 'Đánh giá dịch vụ',
  '/admin/vehicles': 'Phương tiện',
  '/admin/visitors': 'Khách ra vào',
  '/admin/facilities': 'Tài sản và thiết bị',
  '/admin/maintenance': 'Lịch bảo trì',
  '/admin/reports': 'Báo cáo',
  '/admin/users': 'Tài khoản người dùng',
  '/admin/roles': 'Vai trò và phân quyền',
  '/admin/audit-logs': 'Nhật ký hoạt động',
  '/admin/settings': 'Cài đặt hệ thống',
  '/profile': 'Hồ sơ cá nhân',
  '/resident/home': 'Trang chủ cư dân',
  '/resident/apartments': 'Căn hộ của tôi',
  '/resident/invoices': 'Hóa đơn và thanh toán',
  '/resident/payments': 'Lịch sử thanh toán',
  '/resident/requests': 'Phản ánh và yêu cầu',
  '/resident/feedback': 'Đánh giá dịch vụ',
  '/resident/announcements': 'Thông báo',
  '/resident/visitors': 'Khách đến thăm',
  '/resident/vehicles': 'Phương tiện',
  '/resident/profile': 'Hồ sơ cá nhân',
}
