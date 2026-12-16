import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import type { BillingPeriod, Building } from '../types'
import { useAuth } from './AuthContext'
import { STAFF_ROLES } from '../lib/access'

interface UiContextValue {
  buildings: Building[]
  periods: BillingPeriod[]
  refreshLookups: () => void
}

const UiContext = createContext<UiContextValue | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [periods, setPeriods] = useState<BillingPeriod[]>([])
  const [version, setVersion] = useState(0)

  const refreshLookups = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!user || user.role === 'RESIDENT') {
      setBuildings([])
      setPeriods([])
      return
    }
    let alive = true
    api
      .get<Building[]>('/buildings')
      .then((response) => {
        if (alive) setBuildings(response.data)
      })
      .catch(() => undefined)
    if (STAFF_ROLES.includes(user.role)) {
      api
        .get<BillingPeriod[]>('/billing-periods')
        .then((response) => {
          if (alive) setPeriods(response.data)
        })
        .catch(() => undefined)
    }
    return () => {
      alive = false
    }
  }, [user, version])

  const value = useMemo(
    () => ({ buildings, periods, refreshLookups }),
    [buildings, periods, refreshLookups],
  )

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

export const useUi = () => {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi must be used inside UiProvider')
  return ctx
}
