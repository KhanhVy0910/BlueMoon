import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigationType, useOutlet } from 'react-router-dom'

type SlideDirection = 'forward' | 'backward'
type PaneStatus = 'active' | 'entering' | 'exiting'

type TransitionPane = {
  key: string
  order: number
  element: ReactNode
  status: PaneStatus
  direction: SlideDirection
}

const RESIDENT_ROUTE_ORDER: Record<string, number> = {
  '/resident/home': 0,
  '/resident/apartments': 1,
  '/resident/invoices': 2,
  '/resident/payments': 3,
  '/resident/maintenance': 4,
  '/resident/announcements': 5,
  '/resident/vehicles': 6,
  '/resident/cards': 7,
  '/resident/profile': 8,
}

export const TRANSITION_DURATION_MS = 800
export const TRANSITION_EASING = 'cubic-bezier(0.65, 0, 0.35, 1)'
const PANE_GAP_PX = 24

function getResidentRouteOrder(pathname: string): number {
  if (pathname in RESIDENT_ROUTE_ORDER) return RESIDENT_ROUTE_ORDER[pathname]
  if (pathname.startsWith('/resident/invoices/')) return 2.1
  return 0
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getTranslateX(el: HTMLElement): number {
  const { transform } = window.getComputedStyle(el)
  if (!transform || transform === 'none') return 0
  try {
    return new DOMMatrix(transform).m41
  } catch {
    return 0
  }
}

export function ResidentRouteTransition() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const currentOutlet = useOutlet()

  const [panes, setPanes] = useState<TransitionPane[]>(() => [
    {
      key: location.pathname,
      order: getResidentRouteOrder(location.pathname),
      element: currentOutlet,
      status: 'active',
      direction: 'forward',
    },
  ])

  const stageRef = useRef<HTMLDivElement | null>(null)
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const animRefs = useRef<Map<string, Animation>>(new Map())
  const seqRef = useRef(0)
  const pendingAnimSeqRef = useRef(0)
  const animatedSeqRef = useRef(0)

  // Track route changes synchronously before paint so there is zero flash and outgoing panes stay mounted cleanly
  useLayoutEffect(() => {
    const nextKey = location.pathname
    const nextOrder = getResidentRouteOrder(nextKey)

    setPanes((prev) => {
      const activePane = prev.find((pane) => pane.status !== 'exiting') ?? prev[0]

      if (activePane && activePane.key === nextKey) {
        return prev.map((pane) =>
          pane.key === nextKey ? { ...pane, element: currentOutlet } : pane,
        )
      }

      const prevOrder = activePane ? activePane.order : nextOrder
      const direction: SlideDirection =
        nextOrder < prevOrder || (nextOrder === prevOrder && navigationType === 'POP')
          ? 'backward'
          : 'forward'

      if (prefersReducedMotion()) {
        animRefs.current.forEach((anim) => anim.cancel())
        animRefs.current.clear()
        seqRef.current += 1
        pendingAnimSeqRef.current = seqRef.current
        animatedSeqRef.current = seqRef.current
        return [
          {
            key: nextKey,
            order: nextOrder,
            element: currentOutlet,
            status: 'active',
            direction,
          },
        ]
      }

      const nextSeq = seqRef.current + 1
      seqRef.current = nextSeq
      pendingAnimSeqRef.current = nextSeq

      const outgoing = activePane
        ? { ...activePane, status: 'exiting' as const, direction }
        : null
      const incoming: TransitionPane = {
        key: nextKey,
        order: nextOrder,
        element: currentOutlet,
        status: 'entering',
        direction,
      }

      return outgoing ? [outgoing, incoming] : [incoming]
    })
  }, [location.pathname, currentOutlet, navigationType])

  // Start / redirect Web Animations whenever a new transition sequence is queued
  useLayoutEffect(() => {
    const activeKeys = new Set(panes.map((pane) => pane.key))
    animRefs.current.forEach((anim, key) => {
      if (!activeKeys.has(key)) {
        anim.cancel()
        animRefs.current.delete(key)
      }
    })

    const hasTransitioning = panes.some((pane) => pane.status !== 'active')
    if (!hasTransitioning) {
      // Clear finished fill:forwards animations only after exiting DOM node is removed
      animRefs.current.forEach((anim) => anim.cancel())
      animRefs.current.clear()
      if (stageRef.current) stageRef.current.style.height = ''
      return
    }

    const seq = pendingAnimSeqRef.current
    if (seq === 0 || seq === animatedSeqRef.current) return
    animatedSeqRef.current = seq

    const enteringPane = panes.find((pane) => pane.status === 'entering')
    const exitingPane = panes.find((pane) => pane.status === 'exiting')
    const stageEl = stageRef.current

    if (!enteringPane) return

    const enteringNode = nodeRefs.current.get(enteringPane.key)
    const exitingNode = exitingPane ? nodeRefs.current.get(exitingPane.key) : undefined
    if (!enteringNode) return

    const stageWidth = stageEl ? Math.max(320, stageEl.clientWidth - 16) : window.innerWidth
    const travelX = stageWidth + PANE_GAP_PX

    if (stageEl) {
      const exitingH = exitingNode ? exitingNode.offsetHeight : 0
      const enteringH = enteringNode.offsetHeight
      stageEl.style.height = `${Math.max(exitingH, enteringH) + 16}px`
    }

    const exitingPriorAnim = exitingPane ? animRefs.current.get(exitingPane.key) : undefined
    const exitStartX = exitingNode && exitingPriorAnim ? getTranslateX(exitingNode) : 0
    const exitParsedOpacity = exitingNode
      ? Number.parseFloat(window.getComputedStyle(exitingNode).opacity)
      : 1
    const exitStartOpacity = Number.isFinite(exitParsedOpacity) ? exitParsedOpacity : 1

    const enteringPriorAnim = animRefs.current.get(enteringPane.key)
    const enterPriorX = enteringPriorAnim ? getTranslateX(enteringNode) : null
    const enterParsedOpacity = enteringPriorAnim
      ? Number.parseFloat(window.getComputedStyle(enteringNode).opacity)
      : 0.65
    const enterPriorOpacity = Number.isFinite(enterParsedOpacity) ? enterParsedOpacity : 0.65

    const direction = enteringPane.direction

    if (exitingPane && exitingNode) {
      exitingPriorAnim?.cancel()
      const exitTargetX = direction === 'forward' ? -travelX : travelX
      const exitAnim = exitingNode.animate(
        [
          { transform: `translate3d(${exitStartX}px, 0, 0)`, opacity: exitStartOpacity },
          { opacity: Math.min(exitStartOpacity, 0.45), offset: 0.55 },
          { transform: `translate3d(${exitTargetX}px, 0, 0)`, opacity: 0 },
        ],
        {
          duration: TRANSITION_DURATION_MS,
          easing: TRANSITION_EASING,
          fill: 'forwards',
        },
      )
      animRefs.current.set(exitingPane.key, exitAnim)
    }

    let enterStartX: number
    let enterStartOpacity: number

    if (enteringPriorAnim && enterPriorX !== null) {
      enterStartX = enterPriorX
      enterStartOpacity = enterPriorOpacity
    } else if (direction === 'forward') {
      enterStartX = exitingNode ? Math.max(travelX, exitStartX + stageWidth + PANE_GAP_PX) : travelX
      enterStartOpacity = 0.65
    } else {
      enterStartX = exitingNode
        ? Math.min(-travelX, exitStartX - stageWidth - PANE_GAP_PX)
        : -travelX
      enterStartOpacity = 0.65
    }

    enteringPriorAnim?.cancel()
    const enterAnim = enteringNode.animate(
      [
        { transform: `translate3d(${enterStartX}px, 0, 0)`, opacity: enterStartOpacity },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ],
      {
        duration: TRANSITION_DURATION_MS,
        easing: TRANSITION_EASING,
        fill: 'forwards',
      },
    )
    animRefs.current.set(enteringPane.key, enterAnim)

    enterAnim.onfinish = () => {
      if (seqRef.current !== seq) return
      if (stageRef.current) stageRef.current.style.height = ''
      setPanes((curr) =>
        curr
          .filter((pane) => pane.status !== 'exiting')
          .map((pane) => (pane.status === 'entering' ? { ...pane, status: 'active' } : pane)),
      )
    }
  }, [panes])

  useEffect(() => {
    const animations = animRefs.current
    return () => {
      animations.forEach((anim) => anim.cancel())
      animations.clear()
    }
  }, [])

  const isTransitioning = panes.some((pane) => pane.status !== 'active')

  return (
    <div ref={stageRef} className={`bm-resident-stage${isTransitioning ? ' is-transitioning' : ''}`}>
      {panes.map((pane) => {
        const isExiting = pane.status === 'exiting'
        return (
          <div
            key={pane.key}
            ref={(el) => {
              if (el) {
                nodeRefs.current.set(pane.key, el)
              } else {
                nodeRefs.current.delete(pane.key)
              }
            }}
            className={`bm-resident-pane bm-resident-pane--${pane.status}`}
            aria-hidden={isExiting || undefined}
          >
            {pane.element}
          </div>
        )
      })}
    </div>
  )
}
