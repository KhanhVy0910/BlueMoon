import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { App as AntApp, Button, Dropdown, Modal } from 'antd'
import {
  CompassOutlined,
  FileTextOutlined,
  QuestionOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { Role } from '../types'

type TourStep = {
  target?: string
  title: string
  body: string
}

const staffSteps: TourStep[] = [
  {
    target: '#tour-nav',
    title: 'Menu điều hướng',
    body: 'Đây là nơi di chuyển giữa các phân hệ. Nhóm Tài chính, Vận hành và Cư dân được gom lại để bạn tìm nhanh hơn.',
  },
  {
    target: '#tour-notifications',
    title: 'Trung tâm thông báo',
    body: 'Các thông báo mới nhất được tổng hợp tại đây. Nhấn vào một thông báo để mở trang quản lý thông báo.',
  },
  {
    target: '#tour-profile',
    title: 'Tài khoản của bạn',
    body: 'Đổi mật khẩu, cập nhật hồ sơ hoặc đăng xuất khỏi hệ thống.',
  },
  {
    target: '#tour-help',
    title: 'Trợ giúp & xem lại hướng dẫn',
    body: 'Bấm nút dấu hỏi ở góc màn hình để mở lại hướng dẫn sử dụng hoặc xem tài liệu hướng dẫn bất cứ lúc nào.',
  },
]

const residentSteps: TourStep[] = [
  {
    target: '#tour-resident-nav',
    title: 'Menu cư dân',
    body: 'Truy cập nhanh hóa đơn, thanh toán, phản ánh và thông báo của căn hộ bạn đang cư trú.',
  },
  {
    target: '#tour-notifications',
    title: 'Thông báo từ ban quản lý',
    body: 'Các thông báo quan trọng và chưa đọc sẽ được đánh dấu tại đây.',
  },
  {
    target: '#tour-resident-apt',
    title: 'Căn hộ của bạn',
    body: 'Thông tin căn hộ đang liên kết với tài khoản. Nếu thông tin chưa đúng, hãy gửi phản ánh cho ban quản lý.',
  },
  {
    target: '#tour-profile',
    title: 'Hồ sơ cá nhân',
    body: 'Cập nhật thông tin liên hệ, xem phương tiện và thẻ ra vào của bạn.',
  },
  {
    target: '#tour-help',
    title: 'Trợ giúp & xem lại hướng dẫn',
    body: 'Bấm nút dấu hỏi ở góc màn hình để mở lại hướng dẫn sử dụng hoặc xem tài liệu hướng dẫn bất cứ lúc nào.',
  },
]

function stepsForRole(role: Role | undefined) {
  return role === 'RESIDENT' ? residentSteps : staffSteps
}

export function OnboardingTour() {
  const { user, setUser } = useAuth()
  const { message } = AntApp.useApp()
  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [docsOpen, setDocsOpen] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === 'undefined' ? 1280 : window.innerWidth,
    height: typeof window === 'undefined' ? 800 : window.innerHeight,
  }))

  const steps = useMemo(() => stepsForRole(user?.role), [user?.role])
  const isResident = user?.role === 'RESIDENT'

  useEffect(() => {
    if (!user || user.hasCompletedOnboarding) {
      setWelcomeOpen(false)
      return
    }
    setWelcomeOpen(true)
  }, [user])

  const complete = useCallback(async () => {
    if (!user) return
    setTourOpen(false)
    setWelcomeOpen(false)
    setUser({ ...user, hasCompletedOnboarding: true })
    try {
      await api.patch('/auth/onboarding', { completed: true })
    } catch {
      message.warning('Đã hoàn tất hướng dẫn trên thiết bị này. Máy chủ chưa ghi nhận trạng thái.')
    }
  }, [message, setUser, user])

  const startTour = useCallback(() => {
    setDocsOpen(false)
    setWelcomeOpen(false)
    setStepIndex(0)
    setTourOpen(true)
  }, [])

  const snooze = () => {
    // First-time onboarding is considered seen even when dismissed with "Để sau".
    // Users can always replay it from the help (?) button later.
    void complete()
  }

  const currentStep = steps[stepIndex]

  const measure = useCallback(() => {
    setViewport({ width: window.innerWidth, height: window.innerHeight })
    if (!tourOpen || !currentStep?.target) {
      setRect(null)
      return
    }
    const element = document.querySelector(currentStep.target)
    if (!element) {
      setRect(null)
      return
    }
    const rect = element.getBoundingClientRect()
    const margin = 8
    const visible =
      rect.bottom >= margin &&
      rect.top <= window.innerHeight - margin &&
      rect.right >= margin &&
      rect.left <= window.innerWidth - margin
    setRect(visible ? rect : null)
  }, [currentStep?.target, tourOpen])

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [measure])

  useEffect(() => {
    if (!tourOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        void complete()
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
  }, [complete, steps.length, tourOpen])

  if (!user) return null

  const tooltipWidth = Math.min(330, viewport.width - 24)
  const tooltipLeft = rect
    ? Math.max(
        12,
        Math.min(
          viewport.width - tooltipWidth - 12,
          rect.right + 16 + tooltipWidth > viewport.width
            ? rect.left - tooltipWidth - 16
            : rect.right + 16,
        ),
      )
    : Math.max(12, (viewport.width - tooltipWidth) / 2)
  const tooltipTop = rect
    ? Math.max(12, Math.min(viewport.height - 220, rect.top - 8))
    : Math.max(12, viewport.height / 2 - 150)

  const helpMenu = {
    items: [
      {
        key: 'tour',
        icon: <CompassOutlined />,
        label: (
          <div className="bm-help-menu-item">
            <div className="bm-help-menu-title">Hướng dẫn sử dụng</div>
            <div className="bm-help-menu-desc">Khám phá các chức năng của hệ thống</div>
          </div>
        ),
      },
      {
        key: 'docs',
        icon: <FileTextOutlined />,
        label: (
          <div className="bm-help-menu-item">
            <div className="bm-help-menu-title">Tài liệu hướng dẫn</div>
            <div className="bm-help-menu-desc">Xem hướng dẫn chi tiết</div>
          </div>
        ),
      },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === 'tour') startTour()
      if (key === 'docs') setDocsOpen(true)
    },
  }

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
            <Button type="primary" onClick={startTour} icon={<RightOutlined />}>
              Bắt đầu hướng dẫn
            </Button>
          </div>
        }
        width={520}
      >
        <div className="bm-onboarding-welcome">
          <p className="bm-onboarding-lead">Đây là lần đầu bạn sử dụng hệ thống quản lý chung cư.</p>
          <p>Chúng tôi sẽ hướng dẫn nhanh các khu vực chính để bạn bắt đầu công việc thuận tiện hơn.</p>
          <ul>
            <li>Di chuyển giữa các phân hệ bằng menu bên trái.</li>
            <li>Chọn tòa nhà, tầng, căn hộ ngay trong trang cần xem.</li>
            <li>Xem lại hướng dẫn bất cứ lúc nào qua nút trợ giúp.</li>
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
            <div className="bm-tour-progress">
              Bước {stepIndex + 1}/{steps.length}
            </div>
            <h3>{currentStep?.title}</h3>
            <p>{currentStep?.body}</p>
            <div className="bm-tour-actions">
              <Button type="text" onClick={() => void complete()}>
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
                <Button type="primary" onClick={() => void complete()}>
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
                <li>Mở mục Hóa đơn để xem chi tiết từng kỳ và trạng thái thanh toán.</li>
                <li>Theo dõi công nợ và lịch sử giao dịch tại mục Thanh toán.</li>
              </ul>
              <div className="bm-onboarding-doc-title">Phản ánh và thông báo</div>
              <ul>
                <li>Gửi yêu cầu bảo trì kèm mô tả và vị trí cần xử lý.</li>
                <li>Đọc thông báo mới và đánh dấu đã đọc ngay trong trang thông báo.</li>
              </ul>
            </>
          ) : (
            <>
              <div className="bm-onboarding-doc-title">Quy trình tài chính</div>
              <ul>
                <li>Tạo hóa đơn theo kỳ, kiểm tra bản nháp rồi phát hành.</li>
                <li>Ghi nhận thanh toán, phân bổ cho một hoặc nhiều hóa đơn và xác nhận.</li>
                <li>Theo dõi công nợ, tuổi nợ và xuất báo cáo CSV tại mục Báo cáo.</li>
              </ul>
              <div className="bm-onboarding-doc-title">Mẹo sử dụng</div>
              <ul>
                <li>Dùng bộ lọc tòa nhà, tầng, căn hộ trong từng trang để thu hẹp dữ liệu.</li>
                <li>Bấm vào mỗi dòng để mở lớp chi tiết và thao tác nhanh.</li>
                <li>Mở lại hướng dẫn bằng nút dấu hỏi ở góc dưới bên phải.</li>
              </ul>
            </>
          )}
        </div>
      </Modal>
    </>
  )
}
