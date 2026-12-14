import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'bm_lights_on'
const CHANGE_EVENT = 'bm-lights-change'

function readStoredLights(): boolean {
    if (typeof window === 'undefined') return false
    try {
        return window.localStorage.getItem(STORAGE_KEY) === 'true'
    } catch {
        return false
    }
}

export function applyLightsAttribute(lightsOn: boolean): void {
    if (typeof document !== 'undefined') {
        document.documentElement.dataset.bmLights = lightsOn ? 'on' : 'off'
    }
}

applyLightsAttribute(readStoredLights())

export function useLightTheme(): {
    lightsOn: boolean
    toggleLights: () => void
    setLightsOn: (next: boolean) => void
} {
    const [lightsOn, setLightsState] = useState<boolean>(() => readStoredLights())

    useEffect(() => {
        applyLightsAttribute(lightsOn)
    }, [lightsOn])

    useEffect(() => {
        const handleSync = (event: Event) => {
            const detail = (event as CustomEvent<boolean>).detail
            if (typeof detail === 'boolean') {
                setLightsState(detail)
                applyLightsAttribute(detail)
            }
        }
        window.addEventListener(CHANGE_EVENT, handleSync)
        return () => window.removeEventListener(CHANGE_EVENT, handleSync)
    }, [])

    const setLightsOn = useCallback((next: boolean) => {
        try {
            window.localStorage.setItem(STORAGE_KEY, String(next))
        } catch {
            // ignore storage failures
        }
        applyLightsAttribute(next)
        setLightsState(next)
        window.dispatchEvent(new CustomEvent<boolean>(CHANGE_EVENT, { detail: next }))
    }, [])

    const toggleLights = useCallback(() => {
        setLightsOn(!readStoredLights())
    }, [setLightsOn])

    return { lightsOn, toggleLights, setLightsOn }
}
