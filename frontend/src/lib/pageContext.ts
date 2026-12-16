import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { navigation, routeTitles, systemNavigation } from './access'
import { findTabTour } from './tourSteps'
import type { Role } from '../types'

export type AccessibleTabOption = {
  path: string
  label: string
  group: string
}

const RESIDENT_TABS: AccessibleTabOption[] = [
  { path: '/resident/home', label: 'Trang chủ', group: 'Cư trú & Tài chính' },
  { path: '/resident/apartments', label: 'Căn hộ của tôi', group: 'Cư trú & Tài chính' },
  { path: '/resident/invoices', label: 'Hóa đơn', group: 'Cư trú & Tài chính' },
  { path: '/resident/payments', label: 'Thanh toán', group: 'Cư trú & Tài chính' },
  { path: '/resident/maintenance', label: 'Phản ánh', group: 'Dịch vụ & Cá nhân' },
  { path: '/resident/announcements', label: 'Thông báo', group: 'Dịch vụ & Cá nhân' },
  { path: '/resident/vehicles', label: 'Phương tiện', group: 'Dịch vụ & Cá nhân' },
  { path: '/resident/cards', label: 'Thẻ của tôi', group: 'Dịch vụ & Cá nhân' },
  { path: '/resident/profile', label: 'Hồ sơ', group: 'Dịch vụ & Cá nhân' },
]

export function getAccessibleTabs(role: Role | undefined): AccessibleTabOption[] {
  if (!role) return []
  if (role === 'RESIDENT') return RESIDENT_TABS

  const tabs: AccessibleTabOption[] = []
  for (const group of navigation) {
    if (!group.roles.includes(role)) continue
    if (group.children?.length) {
      for (const child of group.children) {
        if (!child.roles.includes(role)) continue
        if (child.path === '/admin/assistant') continue
        tabs.push({ path: child.path, label: child.label, group: group.label })
      }
    } else if (group.path && group.path !== '/admin/assistant') {
      tabs.push({ path: group.path, label: group.label, group: 'Chính' })
    }
  }
  for (const item of systemNavigation) {
    if (!item.roles.includes(role)) continue
    tabs.push({ path: item.path, label: item.label, group: 'Hệ thống' })
  }
  tabs.push({ path: '/profile', label: 'Hồ sơ cá nhân', group: 'Cá nhân' })
  return tabs
}

export function buildStaticTabContext(pathname: string, role: Role | undefined): PageContextSnapshot {
  const pageTitle = resolvePageTitle(pathname)
  const tabTour = findTabTour(pathname, role)
  return {
    pathname,
    pageTitle,
    visibleButtons: [],
    visibleKpis: [],
    tourGuideNotes: (tabTour?.steps ?? []).map((step) => `${step.title}: ${step.body}`),
  }
}

export type PageContextSnapshot = {
  pathname: string
  pageTitle: string
  subtitle?: string
  activeTab?: string
  visibleButtons: string[]
  visibleKpis: string[]
  openModalTitle?: string
  tourGuideNotes: string[]
}

export function resolvePageTitle(pathname: string): string {
  const match = Object.keys(routeTitles)
    .filter((p) => pathname === p || pathname.startsWith(`${p}/`))
    .sort((a, b) => b.length - a.length)[0]
  return match ? routeTitles[match] : 'Blue Moon'
}

function isVisible(el: Element): boolean {
  if (el.closest('.bm-ai-widget, .bm-tour-layer, .bm-admin-pane--exiting, .bm-resident-pane--exiting, [aria-hidden="true"]')) {
    return false
  }
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  const style = window.getComputedStyle(el)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

export function collectLivePageContext(pathname: string, role: Role | undefined): PageContextSnapshot {
  const pageTitle = resolvePageTitle(pathname)
  const tabTour = findTabTour(pathname, role)
  const tourGuideNotes = (tabTour?.steps ?? []).map((step) => `${step.title}: ${step.body}`)

  if (typeof document === 'undefined') {
    return {
      pathname,
      pageTitle,
      visibleButtons: [],
      visibleKpis: [],
      tourGuideNotes,
    }
  }

  const scope =
    document.querySelector('.bm-admin-pane--active, .bm-resident-pane--active') ??
    document.querySelector('main.bm-content, main.bm-resident-content') ??
    document.body

  const subtitleEl = scope.querySelector('.bm-page-subtitle')
  const subtitle = subtitleEl?.textContent?.trim() || undefined

  const activeLabels: string[] = []
  scope.querySelectorAll('.ant-tabs-tab-active, .ant-segmented-item-selected').forEach((el) => {
    if (!isVisible(el)) return
    const text = el.textContent?.replace(/\s+/g, ' ').trim()
    if (text && !activeLabels.includes(text)) activeLabels.push(text)
  })

  const visibleButtons: string[] = []
  scope.querySelectorAll('.bm-page-actions button, .bm-toolbar button').forEach((btn) => {
    if (!isVisible(btn)) return
    const text = btn.textContent?.replace(/\s+/g, ' ').trim()
    if (text && !visibleButtons.includes(text)) visibleButtons.push(text)
  })

  const visibleKpis: string[] = []
  scope.querySelectorAll('.bm-kpi-card').forEach((card) => {
    if (!isVisible(card)) return
    const text = card.textContent?.replace(/\s+/g, ' ').trim()
    if (text) visibleKpis.push(text.slice(0, 140))
  })

  let openModalTitle: string | undefined
  const modalTitles = Array.from(document.querySelectorAll('.ant-modal-title, .ant-drawer-title')).filter(
    (el) => !el.closest('.bm-ai-widget, .bm-tour-layer') && isVisible(el),
  )
  if (modalTitles.length > 0) {
    openModalTitle = modalTitles[modalTitles.length - 1].textContent?.trim() || undefined
  }

  return {
    pathname,
    pageTitle,
    subtitle,
    activeTab: activeLabels.length ? activeLabels.join(' · ') : undefined,
    visibleButtons: visibleButtons.slice(0, 16),
    visibleKpis: visibleKpis.slice(0, 8),
    openModalTitle,
    tourGuideNotes,
  }
}

export function getSuggestedPrompts(pathname: string, role: Role | undefined): string[] {
  if (pathname === '/admin/finance/invoices') {
    return [
      'Quy trình tạo và phát hành hóa đơn như thế nào?',
      'Nút "Phát hành đã chọn" dùng khi nào?',
      'Giải thích các trạng thái hóa đơn trên trang này',
    ]
  }
  if (pathname === '/admin/finance/payments') {
    return [
      'Cách ghi nhận thanh toán và phân bổ cho nhiều hóa đơn?',
      'Khi nào bấm Xác nhận hoặc Thất bại?',
      'Làm sao lọc giao dịch theo căn hộ?',
    ]
  }
  if (pathname === '/admin/finance/debts') {
    return [
      'Cách thu nợ nhanh cho một căn hộ?',
      'Làm sao xuất báo cáo công nợ ra CSV?',
      'Tóm tắt tình hình công nợ đang hiển thị',
    ]
  }
  if (pathname === '/admin/meter-readings') {
    return [
      'Cách nhập Excel chỉ số điện nước hàng loạt?',
      'Khi chỉ số bị Từ chối thì xử lý thế nào?',
      'Quy trình duyệt chỉ số trước khi tạo hóa đơn?',
    ]
  }
  if (pathname === '/admin/access-cards' || pathname === '/admin/vehicles') {
    return [
      'Quy trình duyệt yêu cầu của cư dân trên trang này?',
      'Cách nhập danh sách bằng file Excel?',
      'Giải thích từng nút thao tác ở trang này',
    ]
  }
  if (pathname.startsWith('/admin/buildings') || pathname.startsWith('/admin/apartments')) {
    return [
      'Cách thêm tòa nhà, tầng và căn hộ mới?',
      'Làm sao nhập Excel danh sách mặt bằng?',
      'Trang này đang hiển thị những thống kê nào?',
    ]
  }
  if (pathname === '/resident/invoices' || pathname.startsWith('/resident/invoices/')) {
    return [
      'Làm sao xem chi tiết từng khoản phí trong hóa đơn?',
      'Cách lọc hóa đơn theo từng căn hộ của tôi?',
      'Tôi đã thanh toán thì xem lịch sử ở đâu?',
    ]
  }
  if (pathname === '/resident/maintenance') {
    return [
      'Cách gửi yêu cầu bảo trì/phản ánh mới?',
      'Làm sao theo dõi tiến độ xử lý phản ánh?',
      'Nên điền thông tin gì để kỹ thuật viên xử lý nhanh?',
    ]
  }
  if (pathname === '/resident/vehicles' || pathname === '/resident/cards') {
    return [
      'Quy trình đăng ký xe và xin cấp thẻ gửi xe?',
      'Tại sao nút Yêu cầu thẻ gửi xe bị mờ?',
      'Làm sao theo dõi tiến độ giao thẻ?',
    ]
  }
  if (role === 'RESIDENT') {
    return [
      'Trang này dùng để làm gì?',
      'Cách xem hóa đơn và lịch sử thanh toán của tôi?',
      'Làm sao gửi phản ánh hoặc đăng ký xe mới?',
    ]
  }
  return [
    'Trang hiện tại có những chức năng và nút bấm nào?',
    'Hướng dẫn quy trình tạo hóa đơn và thu tiền theo kỳ',
    'Tóm tắt nhanh các số liệu đang hiển thị trên màn hình',
  ]
}

export function usePageContext(role: Role | undefined) {
  const location = useLocation()
  const [context, setContext] = useState<PageContextSnapshot>(() =>
    collectLivePageContext(location.pathname, role),
  )

  const refresh = useCallback(() => {
    setContext(collectLivePageContext(location.pathname, role))
  }, [location.pathname, role])

  useEffect(() => {
    refresh()
    const timer1 = window.setTimeout(refresh, 350)
    const timer2 = window.setTimeout(refresh, 950)

    let observer: MutationObserver | null = null
    const main = document.querySelector('main.bm-content, main.bm-resident-content')
    if (main && typeof MutationObserver !== 'undefined') {
      let debounceId: number | null = null
      observer = new MutationObserver(() => {
        if (debounceId !== null) window.clearTimeout(debounceId)
        debounceId = window.setTimeout(refresh, 220)
      })
      observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'aria-selected'] })
    }

    return () => {
      window.clearTimeout(timer1)
      window.clearTimeout(timer2)
      observer?.disconnect()
    }
  }, [location.pathname, location.search, refresh])

  return { context, refresh }
}
