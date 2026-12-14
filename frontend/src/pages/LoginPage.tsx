import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { HOME_BY_ROLE } from '../lib/access'
import { consumeBypassIntroOnce } from '../lib/introFlow'
import { useLightTheme } from '../lib/lightTheme'
import { useGraphicsSettings } from '../lib/graphicsSettings'
import { CityScene, type CitySceneMode } from '../components/login/CityScene'
import { IntroSlides } from '../components/login/IntroSlides'
import { WelcomeOverlay } from '../components/login/WelcomeOverlay'
import { LoginModalCard } from '../components/login/LoginModalCard'
import { SnowfallOverlay } from '../components/login/SnowfallOverlay'

type ExperienceStage = 'intro' | 'slides' | 'welcome' | 'login'

export function LoginPage({ initialStage }: { initialStage?: 'intro' | 'login' }) {
  const { user, loading: authLoading } = useAuth()
  const { lightsOn, toggleLights } = useLightTheme()
  const {
    mode: graphicsMode,
    config: graphicsConfig,
    isMobile,
    snowfallEnabled,
  } = useGraphicsSettings()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [bypassedInSpa] = useState<boolean>(() => {
    if (initialStage === 'login') return true
    if (params.get('expired')) return true
    return consumeBypassIntroOnce()
  })

  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [stage, setStage] = useState<ExperienceStage>(() => {
    if (bypassedInSpa) return 'login'
    if (graphicsConfig.skipIntro) return 'slides'
    return 'intro'
  })

  // Skip intro immediately if graphics mode is Lightweight (auto on mobile or manual override)
  useEffect(() => {
    if (graphicsConfig.skipIntro && stage === 'intro') {
      setStage('slides')
    }
  }, [graphicsConfig.skipIntro, stage])

  const [pendingAuthCheck, setPendingAuthCheck] = useState(false)

  // If navigated in-app directly to login while already authenticated (not expired), redirect to dashboard
  useEffect(() => {
    if (bypassedInSpa && !params.get('expired') && !authLoading && user) {
      navigate(HOME_BY_ROLE[user.role], { replace: true })
    }
  }, [bypassedInSpa, params, authLoading, user, navigate])

  // Complete pending Stage 4 auth check once AuthContext finishes validating session
  useEffect(() => {
    if (!pendingAuthCheck || authLoading) return
    setPendingAuthCheck(false)
    if (user) {
      navigate(HOME_BY_ROLE[user.role], { replace: true })
    } else {
      setStage('login')
    }
  }, [pendingAuthCheck, authLoading, user, navigate])

  const handleIntroComplete = useCallback(() => {
    setStage((prev) => (prev === 'intro' ? 'slides' : prev))
  }, [])

  const handleSkipIntro = useCallback(() => {
    setStage('slides')
  }, [])

  const handleSlidesComplete = useCallback(() => {
    setStage('welcome')
  }, [])

  const handleGetStarted = useCallback(() => {
    if (authLoading) {
      setPendingAuthCheck(true)
      return
    }
    if (user) {
      navigate(HOME_BY_ROLE[user.role], { replace: true })
    } else {
      setStage('login')
    }
  }, [authLoading, user, navigate])

  const handleCloseLogin = useCallback(() => {
    setStage('welcome')
  }, [])

  const handleOpenAboutUs = useCallback(() => {
    setStage('slides')
  }, [])

  const handleReplayIntro = useCallback(() => {
    setStage(graphicsConfig.skipIntro ? 'slides' : 'intro')
  }, [graphicsConfig.skipIntro])

  const sceneMode: CitySceneMode =
    stage === 'intro'
      ? 'intro'
      : stage === 'slides'
        ? 'ambient'
        : stage === 'welcome'
          ? 'interactive'
          : 'background'

  return (
    <div className="bm-entry-viewport">
      <CityScene
        mode={sceneMode}
        lightsOn={lightsOn}
        snowEnabled={snowfallEnabled}
        compactMode={isMobile}
        graphicsMode={graphicsMode}
        reducedMotion={reducedMotion}
        onIntroComplete={handleIntroComplete}
        onSkipIntro={handleSkipIntro}
      />

      {stage === 'slides' ? <IntroSlides onComplete={handleSlidesComplete} /> : null}

      {stage === 'welcome' ? (
        <WelcomeOverlay
          loading={pendingAuthCheck}
          lightsOn={lightsOn}
          onToggleLights={toggleLights}
          onGetStarted={handleGetStarted}
          onAboutUs={handleOpenAboutUs}
          onReplayIntro={handleReplayIntro}
        />
      ) : null}

      {stage === 'login' ? (
        <LoginModalCard onClose={handleCloseLogin} onReplayIntro={handleReplayIntro} />
      ) : null}

      <SnowfallOverlay
        count={graphicsConfig.snowfallCount}
        maxDpr={graphicsConfig.snowfallMaxDpr}
        enabled={snowfallEnabled}
        reducedMotion={reducedMotion}
      />
    </div>
  )
}
