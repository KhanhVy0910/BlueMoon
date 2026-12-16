import { useCallback, useEffect, useState } from 'react'
import {
    ApartmentOutlined,
    AuditOutlined,
    BankOutlined,
    SafetyCertificateOutlined,
    TeamOutlined,
} from '@ant-design/icons'

type SlideData = {
    id: string
    step: string
    eyebrow: string
    title: string
    description: string
    highlights: { label: string; detail: string }[]
    icon: React.ReactNode
}

const SLIDES: readonly SlideData[] = [
    {
        id: 'welcome',
        step: '01',
        eyebrow: 'BlueMoon Platform',
        title: 'Welcome to BlueMoon',
        description:
            'Nền tảng quản lý và vận hành khu chung cư hiện đại — kết nối Quản trị viên, Kế toán và Cư dân trên một hệ thống thống nhất.',
        highlights: [
            { label: 'Quản trị thống nhất', detail: 'Tòa nhà, căn hộ, tài chính và dịch vụ tập trung một nơi' },
            { label: 'Phân quyền 3 vai trò', detail: 'Quản trị viên, Kế toán và Cư dân' },
            { label: 'Trải nghiệm đồng bộ', detail: 'Giao diện chuyên biệt cho cả nhân sự vận hành lẫn cư dân' },
        ],
        icon: <BankOutlined />,
    },
    {
        id: 'management',
        step: '02',
        eyebrow: 'Smart Management',
        title: 'Quản lý mặt bằng & cư dân thông minh',
        description:
            'Theo dõi toàn diện cơ cấu tòa nhà, tầng, căn hộ, hợp đồng thuê và biến động nhân khẩu một cách chính xác và có hệ thống.',
        highlights: [
            { label: 'Hồ sơ mặt bằng', detail: 'Quản lý danh sách tòa nhà, tầng, diện tích và trạng thái căn hộ' },
            { label: 'Hợp đồng & Cư trú', detail: 'Phân tách chủ sở hữu, người thuê và lịch sử cư trú minh bạch' },
            { label: 'Lọc theo tòa nhà', detail: 'Chuyển nhanh ngữ cảnh dữ liệu theo từng block ngay trên thanh điều khiển' },
        ],
        icon: <ApartmentOutlined />,
    },
    {
        id: 'community',
        step: '03',
        eyebrow: 'Connected Community',
        title: 'Cộng đồng cư dân gắn kết 24/7',
        description:
            'Cư dân dễ dàng gửi phản ánh kỹ thuật, theo dõi thông báo từ ban quản lý, đăng ký khách đến thăm và quản lý phương tiện cá nhân.',
        highlights: [
            { label: 'Phản ánh & Yêu cầu', detail: 'Tiếp nhận, phân công kỹ thuật viên và cập nhật tiến độ xử lý' },
            { label: 'Thông báo tức thời', detail: 'Phân loại mức độ ưu tiên gửi đúng tòa nhà hoặc toàn chung cư' },
            { label: 'An ninh & Tiện ích', detail: 'Kiểm soát khách ra vào, phương tiện và đánh giá chất lượng dịch vụ' },
        ],
        icon: <TeamOutlined />,
    },
    {
        id: 'operations',
        step: '04',
        eyebrow: 'Transparent Operations',
        title: 'Vận hành minh bạch & tài chính rõ ràng',
        description:
            'Chuẩn hóa quy trình ghi chỉ số điện nước, phát hành hóa đơn định kỳ, kiểm soát công nợ và lập kế hoạch bảo trì thiết bị tòa nhà.',
        highlights: [
            { label: 'Hóa đơn & Thanh toán', detail: 'Quản lý danh mục phí, chỉ số điện nước, thu chi và công nợ theo kỳ' },
            { label: 'Thiết bị & Bảo trì', detail: 'Theo dõi tài sản chung, lịch bảo trì định kỳ và nhật ký công việc' },
            { label: 'Nhật ký & Báo cáo', detail: 'Xuất báo cáo tổng hợp và lưu vết hoạt động hệ thống an toàn' },
        ],
        icon: <AuditOutlined />,
    },
]

function SlideIllustration({ index }: { index: number }) {
    if (index === 0) {
        return (
            <svg viewBox="0 0 280 220" className="bm-slide-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="bmTowerGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#25C5D9" stopOpacity="0.48" />
                        <stop offset="100%" stopColor="#3155D9" stopOpacity="0.14" />
                    </linearGradient>
                </defs>
                <rect x="24" y="182" width="232" height="4" rx="2" fill="rgba(169, 221, 242,0.32)" />
                <rect x="44" y="92" width="42" height="90" rx="4" fill="url(#bmTowerGrad)" stroke="rgba(169, 221, 242,0.5)" />
                <rect x="104" y="54" width="54" height="128" rx="4" fill="url(#bmTowerGrad)" stroke="rgba(169, 221, 242,0.72)" />
                <rect x="174" y="76" width="46" height="106" rx="4" fill="url(#bmTowerGrad)" stroke="rgba(169, 221, 242,0.5)" />
                <circle cx="226" cy="44" r="16" fill="#3155D9" opacity="0.92" />
                <circle cx="233" cy="39" r="13" fill="rgba(43, 42, 58, 0.85)" />
                {[0, 1, 2, 3, 4].map((r) => (
                    <g key={r}>
                        <rect x="115" y={70 + r * 20} width="12" height="9" rx="1.5" fill="#3155D9" opacity="0.88" />
                        <rect x="135" y={70 + r * 20} width="12" height="9" rx="1.5" fill="#70C9ED" opacity="0.65" />
                    </g>
                ))}
            </svg>
        )
    }
    if (index === 1) {
        return (
            <svg viewBox="0 0 280 220" className="bm-slide-svg" aria-hidden="true">
                <rect x="34" y="42" width="212" height="136" rx="12" fill="rgba(43, 42, 58,0.45)" stroke="rgba(169, 221, 242,0.4)" />
                <rect x="52" y="62" width="84" height="46" rx="7" fill="rgba(125, 109, 184,0.16)" stroke="rgba(125, 109, 184,0.5)" />
                <rect x="148" y="62" width="80" height="46" rx="7" fill="rgba(91, 74, 158,0.18)" stroke="rgba(91, 74, 158,0.55)" />
                <rect x="52" y="120" width="176" height="16" rx="4" fill="rgba(255, 255, 255,0.1)" />
                <rect x="52" y="146" width="128" height="14" rx="4" fill="rgba(169, 221, 242,0.22)" />
                <circle cx="72" cy="85" r="9" fill="#25C5D9" opacity="0.9" />
                <circle cx="168" cy="85" r="9" fill="#3155D9" opacity="0.9" />
            </svg>
        )
    }
    if (index === 2) {
        return (
            <svg viewBox="0 0 280 220" className="bm-slide-svg" aria-hidden="true">
                <circle cx="140" cy="110" r="68" fill="none" stroke="rgba(169, 221, 242,0.28)" strokeDasharray="6 6" />
                <circle cx="140" cy="110" r="34" fill="rgba(91, 74, 158,0.42)" stroke="#25C5D9" strokeWidth="1.5" />
                <circle cx="140" cy="42" r="16" fill="rgba(91, 74, 158,0.26)" stroke="#3155D9" />
                <circle cx="78" cy="144" r="16" fill="rgba(125, 109, 184,0.24)" stroke="#25C5D9" />
                <circle cx="202" cy="144" r="16" fill="rgba(125, 109, 184,0.24)" stroke="#25C5D9" />
                <line x1="140" y1="58" x2="140" y2="76" stroke="rgba(255, 255, 255,0.4)" />
                <line x1="92" y1="136" x2="112" y2="125" stroke="rgba(255, 255, 255,0.4)" />
                <line x1="188" y1="136" x2="168" y2="125" stroke="rgba(255, 255, 255,0.4)" />
            </svg>
        )
    }
    return (
        <svg viewBox="0 0 280 220" className="bm-slide-svg" aria-hidden="true">
            <rect x="34" y="44" width="212" height="132" rx="12" fill="rgba(43, 42, 58,0.45)" stroke="rgba(169, 221, 242,0.4)" />
            <rect x="60" y="122" width="22" height="36" rx="4" fill="#25C5D9" opacity="0.7" />
            <rect x="96" y="102" width="22" height="56" rx="4" fill="#25C5D9" opacity="0.85" />
            <rect x="132" y="84" width="22" height="74" rx="4" fill="#3155D9" opacity="0.92" />
            <rect x="168" y="96" width="22" height="62" rx="4" fill="#70C9ED" opacity="0.78" />
            <rect x="204" y="68" width="22" height="90" rx="4" fill="#25C5D9" opacity="0.95" />
        </svg>
    )
}

export function IntroSlides({
    onComplete,
    overview,
}: {
    onComplete: () => void
    overview?: {
        buildingCount: number
        floorCount: number
        apartmentCount: number
    } | null
}) {
    const [index, setIndex] = useState(0)
    const total = SLIDES.length
    const slide = SLIDES[index]
    const isLast = index === total - 1
    const highlightDetail = (label: string, detail: string) => {
        if (label === 'Hồ sơ mặt bằng' && overview) {
            return `Quản lý ${overview.buildingCount} tòa nhà, ${overview.floorCount} tầng và ${overview.apartmentCount} căn hộ đang vận hành`
        }
        return detail
    }

    const goNext = useCallback(() => {
        if (isLast) {
            onComplete()
        } else {
            setIndex((prev) => Math.min(prev + 1, total - 1))
        }
    }, [isLast, onComplete, total])

    const goPrev = useCallback(() => {
        setIndex((prev) => Math.max(prev - 1, 0))
    }, [])

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
                e.preventDefault()
                goNext()
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                goPrev()
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [goNext, goPrev])

    return (
        <div
            className="bm-slides-fullscreen"
            onClick={goNext}
            role="button"
            tabIndex={0}
            aria-label={`Trang giới thiệu ${slide.step} trên 0${total}. Nhấn bất kỳ đâu để tiếp tục`}
        >
            <button
                type="button"
                className="bm-slides-skip-btn"
                onClick={(e) => {
                    e.stopPropagation()
                    onComplete()
                }}
                aria-label="Bỏ qua phần giới thiệu"
            >
                Bỏ qua
            </button>

            <div className="bm-slides-stage" key={slide.id}>
                <div className="bm-slides-top">
                    <div className="bm-slides-eyebrow">
                        <span className="bm-slides-icon">{slide.icon}</span>
                        <span>{slide.eyebrow}</span>
                    </div>
                    <div className="bm-slides-counter" aria-live="polite">
                        <strong>{slide.step}</strong> / 0{total}
                    </div>
                </div>

                <div className="bm-slides-body">
                    <div className="bm-slides-copy">
                        <h1 className="bm-slides-title">{slide.title}</h1>
                        <p className="bm-slides-desc">{slide.description}</p>

                        <div className="bm-slides-highlights">
                            {slide.highlights.map((item) => (
                                <div key={item.label} className="bm-slide-highlight">
                                    <SafetyCertificateOutlined className="bm-slide-highlight-icon" />
                                    <div>
                                        <strong>{item.label}</strong>
                                        <span>{highlightDetail(item.label, item.detail)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bm-slides-visual">
                        <SlideIllustration index={index} />
                    </div>
                </div>
            </div>

            <div className="bm-slides-bottom">
                <div className="bm-slides-hint" aria-hidden="true">
                    {isLast
                        ? 'Nhấn bất kỳ đâu để khám phá BlueMoon'
                        : 'Nhấn bất kỳ đâu để tiếp tục'}
                </div>
            </div>
        </div>
    )
}
