import { ArrowRightOutlined, CompassOutlined, InfoCircleOutlined, MoonOutlined, SunFilled } from '@ant-design/icons'
import { GraphicsSettingsControl } from './GraphicsSettingsControl'

export function WelcomeOverlay({
    loading,
    lightsOn,
    isMobile = false,
    onToggleLights,
    onGetStarted,
    onAboutUs,
    onReplayIntro,
}: {
    loading: boolean
    lightsOn: boolean
    isMobile?: boolean
    onToggleLights: () => void
    onGetStarted: () => void
    onAboutUs: () => void
    onReplayIntro: () => void
}) {
    return (
        <div className="bm-welcome-layer">
            {/* Soft left & right atmospheric edge feathering */}
            <div className="bm-welcome-edge-fade" aria-hidden="true" />

            {/* Top bar with About Us trigger & Christmas snow cover */}
            <header className="bm-welcome-topbar">
                <svg
                    className="bm-topbar-snow"
                    viewBox="0 0 1440 28"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="bmSnowGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                            <stop offset="65%" stopColor="#E0F4FF" stopOpacity="0.88" />
                            <stop offset="100%" stopColor="#B8E4FA" stopOpacity="0.65" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M0,0 L1440,0 L1440,12 C1395,18 1355,8 1310,15 C1265,22 1215,9 1165,16 C1115,23 1070,10 1020,14 C970,18 920,25 865,15 C815,7 770,20 715,14 C660,8 615,22 560,16 C505,10 455,21 405,13 C355,6 310,19 255,14 C205,9 155,22 105,15 C60,9 25,18 0,11 Z"
                        fill="url(#bmSnowGrad)"
                    />
                    <path
                        d="M0,0 L1440,0 L1440,7 C1370,12 1300,5 1230,10 C1150,15 1080,6 1000,11 C920,16 840,7 760,10 C680,14 600,5 520,11 C440,16 360,6 280,10 C200,14 100,6 0,9 Z"
                        fill="#FFFFFF"
                        opacity="0.95"
                    />
                </svg>

                <div
                    className="bm-welcome-topbar-brand bm-clickable-brand"
                    onClick={onReplayIntro}
                    role="button"
                    tabIndex={0}
                    title="Trang chủ Blue Moon"
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onReplayIntro()}
                >
                    <span className="bm-brand-mark bm-intro-mark">
                        <span>◐</span>
                    </span>
                    <span className="bm-welcome-topbar-name">
                        Blue <span>Moon</span>
                    </span>
                </div>

                <nav className="bm-welcome-topbar-nav" aria-label="Điều hướng màn hình chào">
                    <GraphicsSettingsControl variant="toggle" />
                    <button
                        type="button"
                        role="switch"
                        aria-checked={lightsOn}
                        className={`bm-pill-toggle bm-pill-toggle--lights${lightsOn ? ' is-right' : ''}`}
                        onClick={onToggleLights}
                        aria-label={lightsOn ? 'Chế độ sáng (Bật đèn) — nhấn để tắt đèn' : 'Chế độ tối (Tắt đèn) — nhấn để bật đèn'}
                        title={lightsOn ? 'Chế độ sáng (Bật đèn)' : 'Chế độ tối (Tắt đèn)'}
                    >
                        <span className="bm-pill-toggle-thumb" aria-hidden="true" />
                        <span className={`bm-pill-toggle-slot${!lightsOn ? ' is-active' : ''}`}>
                            <MoonOutlined />
                        </span>
                        <span className={`bm-pill-toggle-slot${lightsOn ? ' is-active' : ''}`}>
                            <SunFilled />
                        </span>
                    </button>
                    <button
                        type="button"
                        className="bm-welcome-nav-btn"
                        onClick={onAboutUs}
                    >
                        <InfoCircleOutlined />
                        <span>About Us</span>
                    </button>
                </nav>
            </header>

            {/* Bottom content row */}
            <div className="bm-welcome-bottom">
                <div className="bm-welcome-card">
                    <div
                        className="bm-welcome-brand bm-clickable-brand"
                        onClick={onReplayIntro}
                        role="button"
                        tabIndex={0}
                        title="Trang chủ Blue Moon"
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onReplayIntro()}
                    >
                        <span className="bm-brand-mark">
                            <span style={{ fontSize: 20, lineHeight: 1 }}>◐</span>
                        </span>
                        <div>
                            <div className="bm-welcome-brand-name">
                                Blue <span>Moon</span>
                            </div>
                            <div className="bm-welcome-brand-sub">Smart Residential Ecosystem</div>
                        </div>
                    </div>

                    <h1 className="bm-welcome-title">Welcome to BlueMoon</h1>
                    <p className="bm-welcome-subtitle">
                        Your community. Your home. Your connected living experience.
                    </p>

                    <div className="bm-welcome-actions">
                        <button
                            type="button"
                            className="bm-welcome-cta"
                            onClick={onGetStarted}
                            disabled={loading}
                        >
                            <span>{loading ? 'Đang kiểm tra phiên...' : 'GET STARTED'}</span>
                            <ArrowRightOutlined />
                        </button>
                    </div>

                    {!isMobile ? (
                        <div className="bm-welcome-guide">
                            <CompassOutlined />
                            <span>Kéo để xoay · Cuộn để thu phóng · Chạm tòa nhà đổi đèn · Click bầu trời bắn pháo hoa</span>
                        </div>
                    ) : null}
                </div>

                <div className="bm-welcome-info" aria-label="Thông tin chung cư Blue Moon">
                    <h2>Vận hành thông minh, cư dân hài lòng</h2>
                    <p>
                        Blue Moon tập trung quản lý căn hộ, cư dân, hóa đơn, phản ánh và vận hành tòa nhà trong một
                        hệ thống thống nhất — minh bạch, nhanh chóng và an toàn.
                    </p>
                    <div className="bm-welcome-stats">
                        <div>
                            <strong>360</strong>
                            <span>Căn hộ được quản lý</span>
                        </div>
                        <div>
                            <strong>3</strong>
                            <span>Tòa nhà vận hành</span>
                        </div>
                        <div>
                            <strong>24/7</strong>
                            <span>Hỗ trợ cư dân</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
