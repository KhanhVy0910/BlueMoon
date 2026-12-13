import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import type { BillingPeriod, Building } from '../types'
import { useAuth } from './AuthContext'
import { STAFF_ROLES } from '../lib/access'

interface UiContextValue {
  buildings: Building[]
  periods: BillingPeriod[]
  buildingId: number | null
  periodId: number | null
  setBuildingId: (value: number | null) => void
  setPeriodId: (value: number | null) => void
  refreshLookups: () => void
  selectedBuilding?: Building
  selectedPeriod?: BillingPeriod
}

const UiContext = createContext<UiContextValue | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [periods, setPeriods] = useState<BillingPeriod[]>([])
  const [buildingId, setBuildingId] = useState<number | null>(null)
  const [periodId, setPeriodId] = useState<number | null>(null)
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
          if (!alive) return
          setPeriods(response.data)
          setPeriodId((current) => current ?? response.data[0]?.id ?? null)
        })
        .catch(() => undefined)
    }
    return () => {
      alive = false
    }
  }, [user, version])

  const selectedBuilding = useMemo(
    () => buildings.find((item) => item.id === buildingId),
    [buildings, buildingId],
  )
  const selectedPeriod = useMemo(
    () => periods.find((item) => item.id === periodId),
    [periods, periodId],
  )

  const value = useMemo(
    () => ({
      buildings,
      periods,
      buildingId,
      periodId,
      setBuildingId,
      setPeriodId,
      refreshLookups,
      selectedBuilding,
      selectedPeriod,
    }),
    [buildings, periods, buildingId, periodId, refreshLookups, selectedBuilding, selectedPeriod],
  )

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

export const useUi = () => {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi must be used inside UiProvider')
  return ctx
}
