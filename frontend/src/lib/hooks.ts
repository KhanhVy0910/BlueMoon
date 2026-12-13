import { useCallback, useEffect, useRef, useState } from 'react'
import { api, errorMessage } from './api'

export function useFetch<T>(url: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState<boolean>(!!url)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const first = useRef(true)

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!url) {
      setLoading(false)
      setData(null)
      return
    }
    let alive = true
    setLoading(true)
    setError(null)
    api
      .get<T>(url)
      .then((response) => {
        if (alive) setData(response.data)
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err))
      })
      .finally(() => {
        if (alive) setLoading(false)
        first.current = false
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, version, ...deps])

  return { data, setData, loading, error, reload }
}

export function useLookup<T>(url: string | null) {
  const [data, setData] = useState<T[]>([])
  useEffect(() => {
    if (!url) {
      setData([])
      return
    }
    let alive = true
    api
      .get<T[]>(url)
      .then((response) => {
        if (alive) setData(response.data)
      })
      .catch(() => {
        if (alive) setData([])
      })
    return () => {
      alive = false
    }
  }, [url])
  return data
}

export function useIsMobile(breakpoint = 900) {
  const [mobile, setMobile] = useState(() => window.innerWidth < breakpoint)
  useEffect(() => {
    const media = window.matchMedia(`(max-width: ${breakpoint}px)`)
    const handler = () => setMobile(media.matches)
    handler()
    media.addEventListener('change', handler)
    return () => media.removeEventListener('change', handler)
  }, [breakpoint])
  return mobile
}
