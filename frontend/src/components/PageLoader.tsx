import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BrandLogoIcon } from './BrandIcons'

export function BlueMoonLoader({
    visible = true,
    overlay = false,
    label = 'Đang tải hệ thống Blue Moon...',
}: {
    visible?: boolean
    overlay?: boolean
    label?: string
}) {
    const [shouldRender, setShouldRender] = useState(visible)

    useEffect(() => {
        if (visible) {
            setShouldRender(true)
            return
        }
        const timer = window.setTimeout(() => setShouldRender(false), 480)
        return () => window.clearTimeout(timer)
    }, [visible])

    if (!shouldRender) return null

    return (
        <div
            className={`bm-page-loader${overlay ? ' bm-page-loader--overlay' : ''}${visible ? ' is-visible' : ' is-leaving'}`}
            role="status"
            aria-live="polite"
            aria-label={label}
        >
            <div className="bm-loader-core">
                <div className="bm-loader-emblem">
                    <span className="bm-loader-ring" aria-hidden="true" />
                    <span className="bm-brand-mark bm-loader-mark">
                        <BrandLogoIcon size={24} />
                    </span>
                </div>

                <div className="bm-loader-brand">
                    Blue <span>Moon</span>
                </div>

                <div className="bm-loader-track" aria-hidden="true">
                    <div className="bm-loader-bar" />
                </div>

                <div className="bm-loader-text">{label}</div>
            </div>
        </div>
    )
}

export function RouteProgressBar() {
    const location = useLocation()
    const [status, setStatus] = useState<'idle' | 'loading' | 'finishing'>('idle')
    const isFirstRenderRef = useRef(true)

    useEffect(() => {
        if (isFirstRenderRef.current) {
            isFirstRenderRef.current = false
            return
        }

        setStatus('loading')
        const finishTimer = window.setTimeout(() => setStatus('finishing'), 180)
        const resetTimer = window.setTimeout(() => setStatus('idle'), 520)

        return () => {
            window.clearTimeout(finishTimer)
            window.clearTimeout(resetTimer)
        }
    }, [location.pathname, location.search])

    if (status === 'idle') return null

    return (
        <div className="bm-route-progress" aria-hidden="true">
            <div className={`bm-route-progress-fill is-${status}`} />
        </div>
    )
}
