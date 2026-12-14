import { useCallback, useEffect, useState } from 'react'

export type GraphicsMode = 'full' | 'lightweight'
export type GraphicsSelectionSource = 'auto' | 'manual'

export type GraphicsModeConfig = {
  id: GraphicsMode
  label: string
  description: string
  skipIntro: boolean
  staticCity: boolean
  enableOrbitControls: boolean
  enableCameraAnimations: boolean
  enableAmbientEffects: boolean
  enableTraffic: boolean
  enableAtmosphericParticles: boolean
  enableLandscapingAnimation: boolean
  enableWindowTwinkle: boolean
  frameloop: 'always' | 'demand'
  snowfallCount: number
  snowfallMaxDpr: number
}

export const GRAPHICS_MODE_CONFIGS: Record<GraphicsMode, GraphicsModeConfig> = {
  full: {
    id: 'full',
    label: 'Full Experience',
    description: 'Intro điện ảnh, thành phố 3D tương tác, hiệu ứng môi trường và ánh sáng đầy đủ.',
    skipIntro: false,
    staticCity: false,
    enableOrbitControls: true,
    enableCameraAnimations: true,
    enableAmbientEffects: true,
    enableTraffic: true,
    enableAtmosphericParticles: true,
    enableLandscapingAnimation: true,
    enableWindowTwinkle: true,
    frameloop: 'always',
    snowfallCount: 95,
    snowfallMaxDpr: 1.5,
  },
  lightweight: {
    id: 'lightweight',
    label: 'Lightweight',
    description: 'Bỏ qua intro, giữ nền thành phố 3D tĩnh (demand rendering), tối ưu mượt mà và tiết kiệm pin.',
    skipIntro: true,
    staticCity: true,
    enableOrbitControls: false,
    enableCameraAnimations: false,
    enableAmbientEffects: false,
    enableTraffic: false,
    enableAtmosphericParticles: false,
    enableLandscapingAnimation: false,
    enableWindowTwinkle: false,
    frameloop: 'demand',
    snowfallCount: 30,
    snowfallMaxDpr: 1,
  },
}

const MODE_STORAGE_KEY = 'bm_graphics_mode'
const SNOWFALL_STORAGE_KEY = 'bm_snowfall_enabled'
const CHANGE_EVENT = 'bm-graphics-change'

type GraphicsChangeDetail = {
  storedMode: GraphicsMode | null
  snowfallEnabled: boolean
}

export function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(max-width: 900px)').matches ||
    (window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(max-width: 1024px)').matches)
  )
}

export function getDefaultGraphicsMode(isMobile: boolean): GraphicsMode {
  return isMobile ? 'lightweight' : 'full'
}

function readStoredGraphicsMode(): GraphicsMode | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY)
    if (raw === 'full' || raw === 'lightweight') return raw
    return null
  } catch {
    return null
  }
}

function readStoredSnowfall(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = window.localStorage.getItem(SNOWFALL_STORAGE_KEY)
    if (raw === 'false') return false
    return true
  } catch {
    return true
  }
}

function writeStoredGraphicsMode(mode: GraphicsMode | null): void {
  if (typeof window === 'undefined') return
  try {
    if (mode === null) {
      window.localStorage.removeItem(MODE_STORAGE_KEY)
    } else {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode)
    }
  } catch {
    // ignore storage failures
  }
}

function writeStoredSnowfall(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SNOWFALL_STORAGE_KEY, String(enabled))
  } catch {
    // ignore storage failures
  }
}

function broadcastGraphicsChange(detail: GraphicsChangeDetail): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<GraphicsChangeDetail>(CHANGE_EVENT, { detail }))
}

export function useGraphicsSettings(): {
  mode: GraphicsMode
  storedMode: GraphicsMode | null
  source: GraphicsSelectionSource
  isAuto: boolean
  autoMode: GraphicsMode
  isMobile: boolean
  config: GraphicsModeConfig
  snowfallEnabled: boolean
  setMode: (next: GraphicsMode) => void
  resetToAuto: () => void
  setSnowfallEnabled: (enabled: boolean) => void
  toggleSnowfall: () => void
} {
  const [isMobile, setIsMobile] = useState<boolean>(detectMobileDevice)
  const [storedMode, setStoredMode] = useState<GraphicsMode | null>(readStoredGraphicsMode)
  const [snowfallEnabled, setSnowfallState] = useState<boolean>(readStoredSnowfall)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const widthQuery = window.matchMedia('(max-width: 900px)')
    const coarseQuery = window.matchMedia('(pointer: coarse)')
    const tabletWidthQuery = window.matchMedia('(max-width: 1024px)')
    const updateMobile = () => setIsMobile(detectMobileDevice())
    updateMobile()
    widthQuery.addEventListener('change', updateMobile)
    coarseQuery.addEventListener('change', updateMobile)
    tabletWidthQuery.addEventListener('change', updateMobile)
    return () => {
      widthQuery.removeEventListener('change', updateMobile)
      coarseQuery.removeEventListener('change', updateMobile)
      tabletWidthQuery.removeEventListener('change', updateMobile)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<GraphicsChangeDetail>).detail
      if (!detail) return
      setStoredMode(detail.storedMode)
      setSnowfallState(detail.snowfallEnabled)
    }
    const handleStorage = (event: StorageEvent) => {
      if (event.key === MODE_STORAGE_KEY) {
        setStoredMode(readStoredGraphicsMode())
      } else if (event.key === SNOWFALL_STORAGE_KEY) {
        setSnowfallState(readStoredSnowfall())
      }
    }
    window.addEventListener(CHANGE_EVENT, handleSync)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(CHANGE_EVENT, handleSync)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const setMode = useCallback((next: GraphicsMode) => {
    writeStoredGraphicsMode(next)
    setStoredMode(next)
    broadcastGraphicsChange({
      storedMode: next,
      snowfallEnabled: readStoredSnowfall(),
    })
  }, [])

  const resetToAuto = useCallback(() => {
    writeStoredGraphicsMode(null)
    setStoredMode(null)
    broadcastGraphicsChange({
      storedMode: null,
      snowfallEnabled: readStoredSnowfall(),
    })
  }, [])

  const setSnowfallEnabled = useCallback((enabled: boolean) => {
    writeStoredSnowfall(enabled)
    setSnowfallState(enabled)
    broadcastGraphicsChange({
      storedMode: readStoredGraphicsMode(),
      snowfallEnabled: enabled,
    })
  }, [])

  const toggleSnowfall = useCallback(() => {
    setSnowfallEnabled(!readStoredSnowfall())
  }, [setSnowfallEnabled])

  const autoMode = getDefaultGraphicsMode(isMobile)
  const mode: GraphicsMode = storedMode ?? autoMode
  const source: GraphicsSelectionSource = storedMode === null ? 'auto' : 'manual'

  return {
    mode,
    storedMode,
    source,
    isAuto: storedMode === null,
    autoMode,
    isMobile,
    config: GRAPHICS_MODE_CONFIGS[mode],
    snowfallEnabled,
    setMode,
    resetToAuto,
    setSnowfallEnabled,
    toggleSnowfall,
  }
}
