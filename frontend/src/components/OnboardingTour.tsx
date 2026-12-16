import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { App as AntApp, Button, Dropdown, Modal } from 'antd'
import {
  CompassOutlined,
  FileTextOutlined,
  QuestionOutlined,
  ReloadOutlined,
  RightOutlined,
  SolutionOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import {
  findTabTour,
  residentGlobalSteps,
  staffGlobalSteps,
  type TabTourConfig,
  type TourStep,
} from '../lib/tourSteps'

const TAB_TOUR_STORAGE_PREFIX = 'bm_tab_tours_v1_'

function readSeenTabs(userId: number | undefined): string[] {
  if (!userId || typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(`${TAB_TOUR_STORAGE_PREFIX}${userId}`)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function writeSeenTabs(userId: number | undefined, tabs: string[]) {
  if (!userId || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(`${TAB_TOUR_STORAGE_PREFIX}${userId}`, JSON.stringify(tabs))
  } catch {
    // ignore storage quota errors
  }
}

function isIgnoredElement(element: Element): boolean {
  return Boolean(
    element.closest(
      '.bm-tour-layer, .bm-admin-pane--exiting, .bm-resident-pane--exiting, [aria-hidden="true"]',
    ),
  )
}

function isElementVisible(element: Element): boolean {
  if (isIgnoredElement(element)) return false
  const rect = element.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  const style = window.getComputedStyle(element)
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0'
}

function resolveSingleTarget(selector: string): Element | null {
  if (selector.startsWith('btn:')) {
    const expected = selector.slice(4).trim().toLowerCase()
    const buttons = Array.from(document.querySelectorAll('button')).filter((btn) => isElementVisible(btn))
    const exact = buttons.find((btn) => (btn.textContent ?? '').trim().toLowerCase() === expected)
    if (exact) return exact
    return buttons.find((btn) => (btn.textContent ?? '').trim().toLowerCase().includes(expected)) ?? null
  }
  const matches = Array.from(document.querySelectorAll(selector))
  return matches.find((el) => isElementVisible(el)) ?? null
}

function resolveTourTarget(target?: string | string[]): Element | null {
  if (!target) return null
  const list = Array.isArray(target) ? target : [target]
  for (const selector of list) {
    const el = resolveSingleTarget(selector)
    if (el) return el
  }
  return null
}

function isRouteTransitioning(): boolean {
  return Boolean(
    document.querySelector(
      '.bm-admin-stage.is-transitioning, .bm-resident-stage.is-transitioning, .bm-admin-pane--entering, .bm-resident-pane--entering',
    ),
  )
}

function isActivePaneLoading(): boolean {
  const scope =
    document.querySelector('.bm-admin-pane--active, .bm-resident-pane--active') ??
    document.querySelector('main.bm-content, main.bm-resident-content')
  if (!scope) return false
  const loaders = Array.from(
    scope.querySelectorAll('.bm-table-skeleton, .bm-skeleton-shimmer, .ant-spin-spinning, .ant-skeleton'),
  )
  return loaders.some((el) => isElementVisible(el))
}

function isRectEqual(a: DOMRect | null, b: DOMRect | null): boolean {
  if (!a || !b) return a === b
  return (
    Math.abs(a.top - b.top) < 1 &&
    Math.abs(a.left - b.left) < 1 &&
    Math.abs(a.width - b.width) < 1 &&
    Math.abs(a.height - b.height) < 1
  )
}

type TourMode = 'global' | 'tab'

export function OnboardingTour() {
  const { user, setUser } = useAuth()
  const { message } = AntApp.useApp()
  const location = useLocation()

  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [tourMode, setTourMode] = useState<TourMode>('global')
  const [activeTabTour, setActiveTabTour] = useState<TabTourConfig | null>(null)
  const [docsOpen, setDocsOpen] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [seenTabs, setSeenTabs] = useState<string[]>(() => readSeenTabs(user?.id))
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === 'undefined' ? 1280 : window.innerWidth,
    height: typeof window === 'undefined' ? 800 : window.innerHeight,
  }))

  const suppressAutoPathRef = useRef<string | null>(null)
  const lastPathRef = useRef<string>(location.pathname)

  const isResident = user?.role === 'RESIDENT'
  const globalSteps = useMemo(() => (isResident ? residentGlobalSteps : staffGlobalSteps), [isResident])
  const currentTabTour = useMemo(() => findTabTour(location.pathname, user?.role), [location.pathname, user?.role])

  const steps: TourStep[] = useMemo(() => {
    if (tourMode === 'tab' && activeTabTour) return activeTabTour.steps
    return globalSteps
  }, [activeTabTour, globalSteps, tourMode])

  useEffect(() => {
    setSeenTabs(readSeenTabs(user?.id))
  }, [user?.id])

  useEffect(() => {
    if (lastPathRef.current !== location.pathname) {
      lastPathRef.current = location.pathname
      suppressAutoPathRef.current = null
      if (tourOpen && tourMode === 'tab') {
        setTourOpen(false)
      }
    }
  }, [location.pathname, tourMode, tourOpen])

  useEffect(() => {
    if (!user || user.hasCompletedOnboarding) {
      setWelcomeOpen(false)
      return
    }
    setWelcomeOpen(true)
  }, [user])

  const markTabSeen = useCallback(
    (tabKey: string) => {
      if (!user) return
      setSeenTabs((prev) => {
        if (prev.includes(tabKey)) return prev
        const next = [...prev, tabKey]
        writeSeenTabs(user.id, next)
        return next
      })
    },
    [user],
  )

  const completeGlobal = useCallback(
    async (suppressCurrentTab = false) => {
      if (!user) return
      if (suppressCurrentTab) {
        suppressAutoPathRef.current = location.pathname
      }
      setTourOpen(false)
      setWelcomeOpen(false)
      if (!user.hasCompletedOnboarding) {
        setUser({ ...user, hasCompletedOnboarding: true })
        try {
          await api.patch('/auth/onboarding', { completed: true })
        } catch {
          message.warning('Đã hoàn tất hướng dẫn trên thiết bị này. Máy chủ chưa ghi nhận trạng thái.')
        }
      }
    },
    [location.pathname, message, setUser, user],
  )

  const closeActiveTour = useCallback(
    async (reason: 'finish' | 'skip') => {
      if (tourMode === 'tab') {
        if (activeTabTour) {
          markTabSeen(activeTabTour.key)
        }
        setTourOpen(false)
        return
      }
      await completeGlobal(reason === 'skip')
    },
    [activeTabTour, completeGlobal, markTabSeen, tourMode],
  )

  const startGlobalTour = useCallback(() => {
    setDocsOpen(false)
    setWelcomeOpen(false)
    setActiveTabTour(null)
    setTourMode('global')
    setStepIndex(0)
    setTourOpen(true)
  }, [])

  const startTabTour = useCallback((tab: TabTourConfig) => {
    setDocsOpen(false)
    setWelcomeOpen(false)
    setActiveTabTour(tab)
    setTourMode('tab')
    setStepIndex(0)
    setTourOpen(true)
  }, [])

  const resetTabTours = useCallback(() => {
    if (!user) return
    setSeenTabs([])
    writeSeenTabs(user.id, [])
    suppressAutoPathRef.current = null
    message.success('Đã đặt lại hướng dẫn tất cả các tab. Khi mở từng tab sẽ hiển thị lại hướng dẫn.')
    if (currentTabTour) {
      startTabTour(currentTabTour)
    }
  }, [currentTabTour, message, startTabTour, user])

  // Auto-trigger per-tab tour on first visit only after route transition & data loading settle
  useEffect(() => {
    if (!user || !user.hasCompletedOnboarding) return
    if (welcomeOpen || tourOpen || docsOpen) return
    if (!currentTabTour) return
    if (seenTabs.includes(currentTabTour.key)) return
    if (suppressAutoPathRef.current === location.pathname) return

    let cancelled = false
    let stableTicks = 0
    let prevRect: DOMRect | null = null
    const startedAt = Date.now()
    const firstTarget = currentTabTour.steps[0]?.target
    const MAX_WAIT_MS = 6000
    const POLL_INTERVAL_MS = 140

    let timerId: number | null = null

    const checkReady = () => {
      if (cancelled) return
      const elapsed = Date.now() - startedAt
      const transitioning = isRouteTransitioning()
      const loading = isActivePaneLoading()

      // Always wait for the route slide transition to finish (unless safety timeout reached)
      if (transitioning && elapsed < MAX_WAIT_MS) {
        stableTicks = 0
        prevRect = null
        timerId = window.setTimeout(checkReady, POLL_INTERVAL_MS)
        return
      }

      // Wait for skeletons/spinners to finish before showing the tour (up to safety timeout)
      if (loading && elapsed < MAX_WAIT_MS) {
        stableTicks = 0
        prevRect = null
        timerId = window.setTimeout(checkReady, POLL_INTERVAL_MS)
        return
      }

      const targetEl = resolveTourTarget(firstTarget)
      const currentRect = targetEl ? targetEl.getBoundingClientRect() : null

      if (firstTarget && !currentRect && elapsed < MAX_WAIT_MS) {
        stableTicks = 0
        prevRect = null
        timerId = window.setTimeout(checkReady, POLL_INTERVAL_MS)
        return
      }

      if (currentRect && prevRect && isRectEqual(currentRect, prevRect)) {
        stableTicks += 1
      } else if (!firstTarget) {
        stableTicks += 1
      } else {
        stableTicks = 0
      }
      prevRect = currentRect

      if (stableTicks >= 2 || elapsed >= MAX_WAIT_MS) {
        startTabTour(currentTabTour)
        return
      }

      timerId = window.setTimeout(checkReady, POLL_INTERVAL_MS)
    }

    // Initial delay so route transition has mounted its entering/exiting state
    timerId = window.setTimeout(checkReady, 220)

    return () => {
      cancelled = true
      if (timerId !== null) window.clearTimeout(timerId)
    }
  }, [currentTabTour, docsOpen, location.pathname, seenTabs, startTabTour, tourOpen, user, welcomeOpen])

  const snooze = () => {
    // First-time welcome dismissed with "Để sau": mark global onboarding done,
    // keep per-tab tours active when user navigates to other tabs.
    void completeGlobal(true)
  }

  const currentStep = steps[stepIndex]

  const measure = useCallback(() => {
    setViewport({ width: window.innerWidth, height: window.innerHeight })
    if (!tourOpen || !currentStep?.target) {
      setRect(null)
      return
    }
    const element = resolveTourTarget(currentStep.target)
    if (!element) {
      setRect(null)
      return
    }
    const nextRect = element.getBoundingClientRect()
    const margin = 8
    const visible =
      nextRect.bottom >= margin &&
      nextRect.top <= window.innerHeight - margin &&
      nextRect.right >= margin &&
      nextRect.left <= window.innerWidth - margin
    setRect(visible ? nextRect : null)
  }, [currentStep?.target, tourOpen])

  useEffect(() => {
    if (!tourOpen || !currentStep?.target) return
    const element = resolveTourTarget(currentStep.target)
    if (!element) return
    const r = element.getBoundingClientRect()
    const outOfView = r.top < 16 || r.bottom > window.innerHeight - 16 || r.left < 0 || r.right > window.innerWidth
    if (outOfView) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
      const timer = window.setTimeout(measure, 280)
      return () => window.clearTimeout(timer)
    }
  }, [currentStep?.target, measure, stepIndex, tourOpen])

  useLayoutEffect(() => {
    if (!tourOpen) return
    let rafId: number | null = null
    const scheduleMeasure = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        measure()
      })
    }

    scheduleMeasure()
    window.addEventListener('resize', scheduleMeasure)
    window.addEventListener('scroll', scheduleMeasure, true)
    document.addEventListener('transitionend', scheduleMeasure, true)

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleMeasure)
      const mainContainer = document.querySelector('main.bm-content, main.bm-resident-content')
      if (mainContainer) resizeObserver.observe(mainContainer)
      const targetEl = resolveTourTarget(currentStep?.target)
      if (targetEl) resizeObserver.observe(targetEl)
    }

    let mutationObserver: MutationObserver | null = null
    if (typeof MutationObserver !== 'undefined') {
      const mainContainer = document.querySelector('main.bm-content, main.bm-resident-content')
      if (mainContainer) {
        mutationObserver = new MutationObserver(scheduleMeasure)
        mutationObserver.observe(mainContainer, { childList: true, subtree: true, attributes: true })
      }
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('scroll', scheduleMeasure, true)
      document.removeEventListener('transitionend', scheduleMeasure, true)
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
    }
  }, [currentStep?.target, measure, tourOpen])

  useEffect(() => {
    if (!tourOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        void closeActiveTour('skip')
      }
      if (event.key === 'ArrowRight') {
        setStepIndex((value) => Math.min(steps.length - 1, value + 1))
      }
      if (event.key === 'ArrowLeft') {
        setStepIndex((value) => Math.max(0, value - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeActiveTour, steps.length, tourOpen])

  if (!user) return null

  const tooltipWidth = Math.min(350, viewport.width - 24)
  let tooltipLeft = Math.max(12, (viewport.width - tooltipWidth) / 2)
  let tooltipTop = Math.max(12, viewport.height / 2 - 140)

  if (rect) {
    const spaceRight = viewport.width - rect.right - 16
    const spaceLeft = rect.left - 16
    if (spaceRight >= tooltipWidth) {
      tooltipLeft = rect.right + 16
      tooltipTop = Math.max(12, Math.min(viewport.height - 250, rect.top - 8))
    } else if (spaceLeft >= tooltipWidth) {
      tooltipLeft = rect.left - tooltipWidth - 16
      tooltipTop = Math.max(12, Math.min(viewport.height - 250, rect.top - 8))
    } else {
      tooltipLeft = Math.max(12, Math.min(viewport.width - tooltipWidth - 12, rect.left))
      const spaceBelow = viewport.height - rect.bottom - 16
      tooltipTop =
        spaceBelow >= 230
          ? rect.bottom + 14
          : Math.max(12, rect.top - 240)
    }
  }

  const helpMenu = {
    items: [
      ...(currentTabTour
        ? [
            {
              key: 'tab-tour',
              icon: <SolutionOutlined />,
              label: (
                <div className="bm-help-menu-item">
                  <div className="bm-help-menu-title">Hướng dẫn trang này</div>
                  <div className="bm-help-menu-desc">Chi tiết nút bấm tab {currentTabTour.title}</div>
                </div>
              ),
            },
          ]
        : []),
      {
        key: 'tour',
        icon: <CompassOutlined />,
        label: (
          <div className="bm-help-menu-item">
            <div className="bm-help-menu-title">Hướng dẫn tổng quan</div>
            <div className="bm-help-menu-desc">Khám phá bố cục và các nút chính</div>
          </div>
        ),
      },
      {
        key: 'docs',
        icon: <FileTextOutlined />,
        label: (
          <div className="bm-help-menu-item">
            <div className="bm-help-menu-title">Tài liệu hướng dẫn</div>
            <div className="bm-help-menu-desc">Xem tóm tắt quy trình sử dụng</div>
          </div>
        ),
      },
      {
        key: 'reset-tabs',
        icon: <ReloadOutlined />,
        label: (
          <div className="bm-help-menu-item">
            <div className="bm-help-menu-title">Đặt lại hướng dẫn các tab</div>
            <div className="bm-help-menu-desc">Hiện lại hướng dẫn khi bấm từng tab</div>
          </div>
        ),
      },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === 'tab-tour' && currentTabTour) startTabTour(currentTabTour)
      if (key === 'tour') startGlobalTour()
      if (key === 'docs') setDocsOpen(true)
      if (key === 'reset-tabs') resetTabTours()
    },
  }

  const progressLabel =
    tourMode === 'tab' && activeTabTour
      ? `Tab ${activeTabTour.title} · Bước ${stepIndex + 1}/${steps.length}`
      : `Tổng quan · Bước ${stepIndex + 1}/${steps.length}`

  return (
    <>
      <Dropdown menu={helpMenu} trigger={['click']} placement="topRight">
        <button type="button" className="bm-help-fab" id="tour-help" aria-label="Trợ giúp">
          <QuestionOutlined />
        </button>
      </Dropdown>

      <Modal
        open={welcomeOpen}
        title="Chào mừng bạn đến với Blue Moon"
        onCancel={snooze}
        footer={
          <div className="bm-onboarding-footer">
            <Button onClick={snooze}>Để sau</Button>
            <Button type="primary" onClick={startGlobalTour} icon={<RightOutlined />}>
              Bắt đầu hướng dẫn
            </Button>
          </div>
        }
        width={520}
      >
        <div className="bm-onboarding-welcome">
          <p className="bm-onboarding-lead">Đây là lần đầu bạn đăng nhập vào hệ thống quản lý chung cư.</p>
          <p>Chúng tôi sẽ hướng dẫn tổng quan giao diện, đồng thời khi bạn mở từng tab lần đầu cũng sẽ có hướng dẫn chi tiết từng nút bấm.</p>
          <ul>
            <li>Di chuyển giữa các phân hệ bằng menu bên trái.</li>
            <li>Mỗi tab khi truy cập lần đầu sẽ tự động hiển thị hướng dẫn sử dụng chi tiết.</li>
            <li>Xem lại hoặc đặt lại hướng dẫn bất cứ lúc nào qua nút dấu hỏi (?) ở góc dưới bên phải.</li>
          </ul>
        </div>
      </Modal>

      {tourOpen ? (
        <div className="bm-tour-layer" role="dialog" aria-modal="true" aria-label="Hướng dẫn sử dụng">
          {rect ? (
            <>
              <div className="bm-tour-dim" style={{ top: 0, left: 0, right: 0, height: Math.max(0, rect.top) }} />
              <div className="bm-tour-dim" style={{ top: rect.bottom, left: 0, right: 0, bottom: 0 }} />
              <div
                className="bm-tour-dim"
                style={{ top: rect.top, left: 0, width: Math.max(0, rect.left), height: rect.height }}
              />
              <div
                className="bm-tour-dim"
                style={{ top: rect.top, left: rect.right, right: 0, height: rect.height }}
              />
              <div
                className="bm-tour-ring"
                style={{
                  top: rect.top - 6,
                  left: rect.left - 6,
                  width: rect.width + 12,
                  height: rect.height + 12,
                }}
              />
            </>
          ) : (
            <div className="bm-tour-dim" style={{ inset: 0 }} />
          )}

          <div className="bm-tour-tooltip" style={{ width: tooltipWidth, left: tooltipLeft, top: tooltipTop }}>
            <div className="bm-tour-progress">{progressLabel}</div>
            <h3>{currentStep?.title}</h3>
            <p>{currentStep?.body}</p>
            <div className="bm-tour-actions">
              <Button type="text" onClick={() => void closeActiveTour('skip')}>
                Bỏ qua
              </Button>
              <Button disabled={stepIndex === 0} onClick={() => setStepIndex((value) => Math.max(0, value - 1))}>
                Quay lại
              </Button>
              {stepIndex < steps.length - 1 ? (
                <Button type="primary" onClick={() => setStepIndex((value) => Math.min(steps.length - 1, value + 1))}>
                  Tiếp theo
                </Button>
              ) : (
                <Button type="primary" onClick={() => void closeActiveTour('finish')}>
                  Hoàn tất
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <Modal open={docsOpen} title="Tài liệu hướng dẫn" footer={null} onCancel={() => setDocsOpen(false)} width={560}>
        <div className="bm-onboarding-doc">
          {isResident ? (
            <>
              <div className="bm-onboarding-doc-title">Hóa đơn và thanh toán</div>
              <ul>
                <li>Mở mục Hóa đơn để xem chi tiết từng kỳ và bấm Chi tiết để kiểm tra từng khoản phí.</li>
                <li>Theo dõi công nợ và lịch sử giao dịch tại mục Thanh toán.</li>
              </ul>
              <div className="bm-onboarding-doc-title">Dịch vụ cư dân</div>
              <ul>
                <li>Gửi yêu cầu bảo trì tại mục Phản ánh bằng nút Gửi yêu cầu.</li>
                <li>Đăng ký xe mới tại mục Phương tiện và xin cấp thẻ gửi xe tại mục Thẻ của tôi.</li>
                <li>Đọc thông báo mới và bấm Đánh dấu đã đọc ngay trong trang Thông báo.</li>
              </ul>
            </>
          ) : (
            <>
              <div className="bm-onboarding-doc-title">Quy trình tài chính</div>
              <ul>
                <li>Thiết lập Danh mục phí, Kỳ thanh toán, Công tơ và duyệt Chỉ số điện nước.</li>
                <li>Tạo hóa đơn theo kỳ, kiểm tra bản nháp rồi Phát hành.</li>
                <li>Ghi nhận thanh toán, phân bổ cho một hoặc nhiều hóa đơn và Xác nhận.</li>
                <li>Theo dõi công nợ, chạy Đối soát và xuất báo cáo CSV tại mục Công nợ / Báo cáo.</li>
              </ul>
              <div className="bm-onboarding-doc-title">Mẹo sử dụng</div>
              <ul>
                <li>Dùng bộ lọc tòa nhà, tầng, căn hộ trong từng trang để thu hẹp dữ liệu.</li>
                <li>Bấm vào mỗi dòng trong bảng để mở ngăn chi tiết và thao tác nhanh.</li>
                <li>Bấm nút dấu hỏi (?) ở góc dưới bên phải để xem lại hướng dẫn của từng tab bất cứ lúc nào.</li>
              </ul>
            </>
          )}
        </div>
      </Modal>
    </>
  )
}
