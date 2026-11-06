import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { App as AntApp, Button, Dropdown, Modal, Tour, type MenuProps, type TourProps } from 'antd'
import { CompassOutlined, QuestionCircleOutlined, ReadOutlined } from '@ant-design/icons'
import { useAuth } from './AuthContext'
import { api, errorMessage } from '../lib/api'
import { navigation, systemNavigation } from '../lib/access'
import type { Role, User } from '../types'

interface OnboardingContextValue {
  startTour: () => void
  openHelpDoc: () => void
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null)

type TourStepConfig = {
  selector: string
  title: string
  description: string
  placement?: TourProps['placement']
}

const adminSteps: TourStepConfig[] = [
  {
    selector: '#tour-sidebar-nav',
    title: 'Menu điều hướng',
    description:
      'Đây là khu vực giúp bạn di chuyển giữa các chức năng chính của hệ thống. Hãy chọn một mục để truy cập trang tương ứng.',
    placement: 'right',
  },
  {
    selector: '#tour-header-filters',
    title: 'Bộ lọc tòa nhà và kỳ',
    description:
      'Chọn tòa nhà hoặc kỳ báo cáo để thu hẹp dữ liệu hiển thị trên toàn bộ hệ thống.',
    placement: 'bottom',
  },
  {
    selector: '#tour-notifications',
    title: 'Thông báo',
    description: 'Xem nhanh các thông báo mới nhất từ ban quản lý. Nhấn vào để mở danh sách đầy đủ.',
    placement: 'bottom',
  },
  {
    selector: '#tour-user-menu',
    title: 'Tài khoản của bạn',
    description: 'Tại đây bạn có thể cập nhật hồ sơ, đổi mật khẩu hoặc đăng xuất khỏi hệ thống.',
    placement: 'bottom',
  },
  {
    selector: '#tour-content',
    title: 'Khu vực làm việc',
    description:
      'Nội dung của từng trang sẽ hiển thị ở đây. Bạn có thể quản lý mặt bằng, cư dân, tài chính, dịch vụ và vận hành.',
    placement: 'top',
  },
  {
    selector: '#tour-help-button',
    title: 'Trợ giúp',
    description:
      'Bất cứ lúc nào cần hỗ trợ, hãy bấm nút này để xem lại hướng dẫn sử dụng hoặc mở tài liệu chi tiết.',
    placement: 'left',
  },
]

const residentSteps: TourStepConfig[] = [
  {
    selector: '#tour-resident-nav',
    title: 'Menu cư dân',
    description:
      'Di chuyển nhanh giữa trang chủ, căn hộ, hóa đơn, phản ánh, thông báo và các tiện ích dành cho cư dân.',
    placement: 'bottom',
  },
  {
    selector: '#tour-notifications',
    title: 'Thông báo',
    description: 'Các thông báo mới từ ban quản lý sẽ xuất hiện tại đây.',
    placement: 'bottom',
  },
  {
    selector: '#tour-user-menu',
    title: 'Tài khoản của bạn',
    description: 'Xem hồ sơ cá nhân hoặc đăng xuất khỏi cổng cư dân.',
    placement: 'bottom',
  },
  {
    selector: '#tour-content',
    title: 'Nội dung trang',
    description:
      'Theo dõi hóa đơn, thanh toán, gửi phản ánh kèm ảnh, đăng ký khách đến thăm và phương tiện ngay tại đây.',
    placement: 'top',
  },
  {
    selector: '#tour-help-button',
    title: 'Trợ giúp',
    description: 'Bấm nút này để xem lại hướng dẫn hoặc mở tài liệu sử dụng chi tiết.',
    placement: 'left',
  },
]

const residentGuide = [
  'Trang chủ: theo dõi tổng quan công nợ, hóa đơn và phản ánh của bạn.',
  'Căn hộ của tôi: xem thông tin căn hộ và thành viên đang sinh sống.',
  'Hóa đơn và thanh toán: tra cứu hóa đơn, trạng thái thanh toán và lịch sử giao dịch.',
  'Phản ánh và yêu cầu: gửi yêu cầu kèm ảnh, theo dõi tiến độ và đánh giá sau khi hoàn thành.',
  'Đánh giá dịch vụ: gửi ý kiến về chất lượng dịch vụ của ban quản lý.',
  'Thông báo: cập nhật các thông tin mới nhất từ ban quản lý.',
  'Khách đến thăm: đăng ký khách và nhận mã xác nhận ra vào.',
  'Phương tiện: đăng ký xe máy, ô tô gửi tại tòa nhà.',
  'Hồ sơ cá nhân: cập nhật thông tin liên hệ của bạn.',
]

const getMountableSteps = (role: Role | undefined): { steps: NonNullable<TourProps['steps']>; missing: boolean } => {
  const configs = role === 'RESIDENT' ? residentSteps : adminSteps
  const available = configs.filter((config) => {
    const element = document.querySelector<HTMLElement>(config.selector)
    if (!element) return false
    const rect = element.getBoundingClientRect()
    return rect.width > 0 || rect.height > 0
  })
  const steps = available.map((config, index) => ({
    title: config.title,
    description: config.description,
    placement: config.placement,
    target: () => document.querySelector<HTMLElement>(config.selector) ?? document.body,
    nextButtonProps: { children: index === available.length - 1 ? 'Hoàn tất' : 'Tiếp theo' },
    prevButtonProps: { children: 'Quay lại' },
  }))
  return { steps, missing: available.length === 0 }
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { user, loading, setUser } = useAuth()
  const { message } = AntApp.useApp()
  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [helpMenuOpen, setHelpMenuOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [current, setCurrent] = useState(0)
  const [steps, setSteps] = useState<NonNullable<TourProps['steps']>>([])
  const promptedUser = useRef<number | null>(null)
  const completing = useRef(false)

  useEffect(() => {
    if (!user) {
      promptedUser.current = null
      return
    }
    if (loading) return
    if (user.hasCompletedOnboarding) return
    if (promptedUser.current === user.id) return
    promptedUser.current = user.id
    setWelcomeOpen(true)
  }, [user, loading])

  const markCompleted = useCallback(async () => {
    if (!user || user.hasCompletedOnboarding || completing.current) return
    completing.current = true
    try {
      const response = await api.patch<{ user: User }>('/auth/onboarding', { completed: true })
      setUser(response.data.user)
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      completing.current = false
    }
  }, [user, setUser, message])

  const startTour = useCallback(() => {
    const { steps: nextSteps, missing } = getMountableSteps(user?.role)
    if (missing) {
      message.info('Chưa có nội dung hướng dẫn phù hợp trên trang hiện tại.')
      return
    }
    setWelcomeOpen(false)
    setHelpOpen(false)
    setHelpMenuOpen(false)
    setSteps(nextSteps)
    setCurrent(0)
    setTourOpen(true)
  }, [user?.role, message])

  const closeTour = useCallback(() => {
    setTourOpen(false)
    void markCompleted()
  }, [markCompleted])

  const postponeWelcome = useCallback(() => {
    setWelcomeOpen(false)
  }, [])

  const openHelpDoc = useCallback(() => {
    setHelpMenuOpen(false)
    setHelpOpen(true)
  }, [])

  const guideItems = useMemo(() => {
    if (!user) return []
    if (user.role === 'RESIDENT') return residentGuide
    const items: string[] = []
    navigation.forEach((group) => {
      if (!group.roles.includes(user.role)) return
      if ('children' in group && group.children) {
        const children = group.children.filter((child) => child.roles.includes(user.role))
        if (children.length) items.push(`${group.label}: ${children.map((child) => child.label).join(', ')}`)
      } else {
        items.push(group.label)
      }
    })
    systemNavigation.forEach((item) => {
      if (item.roles.includes(user.role)) items.push(item.label)
    })
    return items
  }, [user])

  const helpMenuItems: MenuProps['items'] = [
    {
      key: 'tour',
      icon: <CompassOutlined />,
      label: (
        <div className="bm-help-menu-item">
          <div className="bm-help-menu-title">Hướng dẫn sử dụng</div>
          <div className="bm-help-menu-desc">Khám phá các chức năng của website</div>
        </div>
      ),
    },
    {
      key: 'docs',
      icon: <ReadOutlined />,
      label: (
        <div className="bm-help-menu-item">
          <div className="bm-help-menu-title">Tài liệu hướng dẫn</div>
          <div className="bm-help-menu-desc">Xem hướng dẫn chi tiết</div>
        </div>
      ),
    },
  ]

  const value = useMemo(() => ({ startTour, openHelpDoc }), [startTour, openHelpDoc])

  return (
    <OnboardingContext.Provider value={value}>
      {children}

      <Modal
        open={welcomeOpen}
        title="Chào mừng bạn đến với hệ thống!"
        onCancel={postponeWelcome}
        centered
        width={540}
        footer={
          <div className="bm-onboarding-footer">
            <Button onClick={postponeWelcome}>Để sau</Button>
            <Button type="primary" onClick={startTour}>
              Bắt đầu hướng dẫn
            </Button>
          </div>
        }
      >
        <div className="bm-onboarding-welcome">
          <p className="bm-onboarding-lead">Đây là lần đầu tiên bạn sử dụng hệ thống Blue Moon.</p>
          <p>Chúng tôi sẽ hướng dẫn bạn nhanh qua các chức năng chính của website.</p>
          <ul>
            <li>Làm sáng từng khu vực cần chú ý.</li>
            <li>Giải thích ngắn gọn ngay bên cạnh khu vực đó.</li>
            <li>Bạn có thể bỏ qua hướng dẫn bất cứ lúc nào.</li>
          </ul>
        </div>
      </Modal>

      <Modal
        open={helpOpen}
        title="Tài liệu hướng dẫn Blue Moon"
        onCancel={() => setHelpOpen(false)}
        width={620}
        footer={
          <div className="bm-onboarding-footer">
            <Button onClick={() => setHelpOpen(false)}>Đóng</Button>
            <Button
              type="primary"
              onClick={() => {
                setHelpOpen(false)
                startTour()
              }}
            >
              Bắt đầu hướng dẫn
            </Button>
          </div>
        }
      >
        <div className="bm-onboarding-doc">
          <p>
            Hệ thống Blue Moon hỗ trợ quản lý chung cư toàn diện: mặt bằng, cư dân, tài chính, dịch vụ cư dân và
            vận hành tòa nhà.
          </p>
          <div className="bm-onboarding-doc-title">Các chức năng dành cho bạn</div>
          <ul>
            {guideItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="bm-note">
            Cần hỗ trợ thêm? Hotline <strong>1900 6868</strong> · Email <strong>support@bluemoon.vn</strong> hoặc xem
            tài liệu API tại{' '}
            <a href="/swagger-ui/index.html" target="_blank" rel="noreferrer">
              /swagger-ui
            </a>
            .
          </div>
        </div>
      </Modal>

      {user ? (
        <Dropdown
          open={helpMenuOpen}
          onOpenChange={setHelpMenuOpen}
          trigger={['click']}
          placement="topRight"
          menu={{
            items: helpMenuItems,
            onClick: ({ key }) => {
              if (key === 'tour') startTour()
              if (key === 'docs') openHelpDoc()
            },
          }}
        >
          <button id="tour-help-button" type="button" className="bm-help-fab" aria-label="Trợ giúp">
            <QuestionCircleOutlined />
          </button>
        </Dropdown>
      ) : null}

      <Tour
        open={tourOpen}
        current={current}
        onChange={setCurrent}
        onClose={closeTour}
        onFinish={closeTour}
        steps={steps}
        zIndex={1200}
        mask={{ color: 'rgba(16, 24, 40, 0.62)' }}
        scrollIntoViewOptions={{ block: 'center', behavior: 'smooth' }}
        indicatorsRender={(index, total) => (
          <span className="bm-tour-progress">
            Bước {index + 1}/{total}
          </span>
        )}
        actionsRender={(originNode) => (
          <div className="bm-tour-actions">
            <Button type="text" size="small" onClick={closeTour}>
              Bỏ qua
            </Button>
            {originNode}
          </div>
        )}
      />
    </OnboardingContext.Provider>
  )
}

export const useOnboarding = () => {
  const ctx = useContext(OnboardingContext)
  if (!ctx) throw new Error('useOnboarding must be used inside OnboardingProvider')
  return ctx
}
