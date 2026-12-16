import { useEffect, useState } from 'react'
import { useLightTheme } from '../lib/lightTheme'

const SPLASH_EVENT = 'bm:post-login-splash'

export function triggerPostLoginSplash(fullName?: string) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(SPLASH_EVENT, { detail: { fullName: fullName || '' } }))
}

export function PostLoginSplash() {
  const { lightsOn } = useLightTheme()
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [name, setName] = useState('')

  useEffect(() => {
    let leaveTimer: number | null = null
    let hideTimer: number | null = null

    const onTrigger = (event: Event) => {
      const detail = (event as CustomEvent<{ fullName?: string }>).detail
      setName(detail?.fullName ?? '')
      setLeaving(false)
      setVisible(true)

      if (leaveTimer !== null) window.clearTimeout(leaveTimer)
      if (hideTimer !== null) window.clearTimeout(hideTimer)

      leaveTimer = window.setTimeout(() => setLeaving(true), 1550)
      hideTimer = window.setTimeout(() => {
        setVisible(false)
        setLeaving(false)
      }, 1950)
    }

    window.addEventListener(SPLASH_EVENT, onTrigger)
    return () => {
      window.removeEventListener(SPLASH_EVENT, onTrigger)
      if (leaveTimer !== null) window.clearTimeout(leaveTimer)
      if (hideTimer !== null) window.clearTimeout(hideTimer)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      className={`bm-post-login-splash${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Đang vào hệ thống Blue Moon"
    >
      <div className="bm-splash-core">
        <div className="bm-splash-draw-stage">
          {/* Architectural hexagonal wireframe trace */}
          <svg
            className="bm-splash-trace"
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              className="bm-splash-stroke bm-splash-stroke--left"
              d="M60 10 L16 35 L16 85 L60 110"
              stroke="#FF5C34"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="bm-splash-stroke bm-splash-stroke--right"
              d="M60 10 L104 35 L104 85 L60 110"
              stroke={lightsOn ? '#351E28' : '#D7EFFF'}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Progressive drawn-in logo reveal */}
          <div className="bm-splash-logo-reveal">
            <img
              src={lightsOn ? '/logo-bm.png' : '/logo-bm-dark.png'}
              alt="Blue Moon"
              className="bm-splash-logo"
            />
          </div>
        </div>

        <div className="bm-splash-brand">
          Blue <span>Moon</span>
        </div>
        <div className="bm-splash-sub">
          {name ? `Chào mừng trở lại, ${name}` : 'Chào mừng bạn đến với Blue Moon'}
        </div>
        <div className="bm-splash-bar" aria-hidden="true">
          <span className="bm-splash-bar-fill" />
        </div>
      </div>
    </div>
  )
}
