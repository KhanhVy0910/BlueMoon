import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useGraphicsSettings } from '../../lib/graphicsSettings'
import { useLightTheme } from '../../lib/lightTheme'
import { CityScene, type CitySceneMode } from './CityScene'
import { SnowfallOverlay } from './SnowfallOverlay'

export type EntryIntroHandlers = {
  onIntroComplete?: () => void
  onSkipIntro?: () => void
}

type EntrySceneContextValue = {
  setSceneMode: (mode: CitySceneMode) => void
  setIntroHandlers: (handlers: EntryIntroHandlers) => void
}

const EntrySceneContext = createContext<EntrySceneContextValue | null>(null)

export function useEntryScene(): EntrySceneContextValue {
  const value = useContext(EntrySceneContext)
  if (!value) {
    throw new Error('useEntryScene must be used within EntrySceneLayout')
  }
  return value
}

export function EntrySceneLayout() {
  const location = useLocation()
  const { lightsOn } = useLightTheme()
  const {
    mode: graphicsMode,
    config: graphicsConfig,
    isMobile,
    snowfallEnabled,
  } = useGraphicsSettings()

  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [sceneMode, setSceneMode] = useState<CitySceneMode>(() => {
    if (location.pathname === '/' && !graphicsConfig.skipIntro) return 'intro'
    return 'background'
  })

  const introHandlersRef = useRef<EntryIntroHandlers>({})

  const setIntroHandlers = useCallback((handlers: EntryIntroHandlers) => {
    introHandlersRef.current = handlers
  }, [])

  const handleIntroComplete = useCallback(() => {
    introHandlersRef.current.onIntroComplete?.()
  }, [])

  const handleSkipIntro = useCallback(() => {
    introHandlersRef.current.onSkipIntro?.()
  }, [])

  const contextValue = useMemo(
    () => ({ setSceneMode, setIntroHandlers }),
    [setSceneMode, setIntroHandlers],
  )

  return (
    <EntrySceneContext.Provider value={contextValue}>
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

        <Outlet />

        <SnowfallOverlay
          count={graphicsConfig.snowfallCount}
          maxDpr={graphicsConfig.snowfallMaxDpr}
          enabled={snowfallEnabled}
          reducedMotion={reducedMotion}
        />
      </div>
    </EntrySceneContext.Provider>
  )
}
