import { ArrowRightOutlined, CompassOutlined, InfoCircleOutlined, MoonOutlined, SunFilled } from '@ant-design/icons'
import { GraphicsSettingsControl } from './GraphicsSettingsControl'
import { BrandLogoIcon } from '../BrandIcons'
import { LanguageToggle } from '../LanguageToggle'
import { useLanguage } from '../../lib/i18n'

export function WelcomeOverlay({
    loading,
    lightsOn,
    overview,
    onToggleLights,
    onGetStarted,
    onAboutUs,
    onReplayIntro,
}: {
    loading: boolean
    lightsOn: boolean
    overview?: { buildingCount: number; apartmentCount: number } | null
    onToggleLights: () => void
    onGetStarted: () => void
    onAboutUs: () => void
    onReplayIntro: () => void
}) {
    const { t } = useLanguage()
    return (
        <div className="bm-welcome-layer">
            {/* Soft left & right atmospheric edge feathering */}
            <div className="bm-welcome-edge-fade" aria-hidden="true" />

            {/* Top bar with About Us trigger */}
            <header className="bm-welcome-topbar">
                <div
                    className="bm-welcome-topbar-brand bm-clickable-brand"
                    onClick={onReplayIntro}
                    role="button"
                    tabIndex={0}
                    title="Trang chủ Blue Moon"
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onReplayIntro()}
                >
                    <span className="bm-brand-mark bm-intro-mark">
                        <BrandLogoIcon size={20} />
                    </span>
                    <span className="bm-welcome-topbar-name">
                        Blue <span>Moon</span>
                    </span>
                </div>

                <nav className="bm-welcome-topbar-nav" aria-label="Điều hướng màn hình chào">
                    <LanguageToggle />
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
                            <BrandLogoIcon size={22} />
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

                    <div className="bm-welcome-guide">
                        <CompassOutlined />
                        <span>Kéo để xoay · Cuộn để thu phóng · Chạm tòa nhà đổi đèn · Click bầu trời bắn pháo hoa</span>
                    </div>
                </div>

                <div className="bm-welcome-info" aria-label={t('Thông tin chung cư Blue Moon', 'Blue Moon Condominium Info')}>
                    <h2>{t('Vận hành thông minh, cư dân hài lòng', 'Smart operations, happy residents')}</h2>
                    <p>
                        {t(
                            'Blue Moon tập trung quản lý căn hộ, cư dân, hóa đơn, phản ánh và vận hành tòa nhà trong một hệ thống thống nhất — minh bạch, nhanh chóng và an toàn.',
                            'Blue Moon unifies apartments, residents, invoices, maintenance requests, and building operations in one transparent, fast, and secure platform.',
                        )}
                    </p>
                    <div className="bm-welcome-stats">
                        <div>
                            <strong>{overview ? overview.apartmentCount.toLocaleString('vi-VN') : '—'}</strong>
                            <span>Căn hộ được quản lý</span>
                        </div>
                        <div>
                            <strong>{overview ? overview.buildingCount.toLocaleString('vi-VN') : '—'}</strong>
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
