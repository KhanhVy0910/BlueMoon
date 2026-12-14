import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigationType, useOutlet } from 'react-router-dom'
import { SIDEBAR_TRANSITION_EASING, SIDEBAR_TRANSITION_MS } from './AdminRouteTransition'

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

export const TRANSITION_DURATION_MS = SIDEBAR_TRANSITION_MS
export const TRANSITION_EASING = SIDEBAR_TRANSITION_EASING
const PANE_GAP_PX = 28

function getResidentRouteOrder(pathname: string): number {
  if (pathname in RESIDENT_ROUTE_ORDER) return RESIDENT_ROUTE_ORDER[pathname]
  if (pathname.startsWith('/resident/invoices/')) return 2.1
  return 0
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getTranslateY(el: HTMLElement): number {
  const { transform } = window.getComputedStyle(el)
  if (!transform || transform === 'none') return 0
  try {
    return new DOMMatrix(transform).m42
  } catch {
    return 0
  }
}

function clearStageStyles(stage: HTMLDivElement | null, nodes: Map<string, HTMLDivElement>) {
  if (stage) {
    stage.style.height = ''
  }
  nodes.forEach((node) => {
    node.style.height = ''
    node.style.overflow = ''
  })
}

export function ResidentRouteTransition() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const currentOutlet = useOutlet()
  const routeKey = `${location.pathname}${location.search}`

  const [panes, setPanes] = useState<TransitionPane[]>(() => [
    {
      key: routeKey,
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
    const nextOrder = getResidentRouteOrder(location.pathname)

    setPanes((prev) => {
      const activePane = prev.find((pane) => pane.status !== 'exiting') ?? prev[0]

      if (activePane && activePane.key === routeKey) {
        return prev.map((pane) =>
          pane.key === routeKey ? { ...pane, element: currentOutlet } : pane,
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
            key: routeKey,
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
        key: routeKey,
        order: nextOrder,
        element: currentOutlet,
        status: 'entering',
        direction,
      }

      return outgoing ? [outgoing, incoming] : [incoming]
    })
  }, [routeKey, location.pathname, currentOutlet, navigationType])

  // Start / redirect Web Animations vertically to match the left sidebar navigation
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
      clearStageStyles(stageRef.current, nodeRefs.current)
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

    const prevScrollY = typeof window !== 'undefined' ? window.scrollY : 0
    const savedExitScroll = exitingNode
      ? prevScrollY > 0
        ? prevScrollY
        : exitingNode.scrollTop
      : 0
    if (prevScrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }

    const exitingPriorAnim = exitingPane ? animRefs.current.get(exitingPane.key) : undefined
    const exitStartY = exitingNode && exitingPriorAnim ? getTranslateY(exitingNode) : 0
    const exitParsedOpacity = exitingNode
      ? Number.parseFloat(window.getComputedStyle(exitingNode).opacity)
      : 1
    const exitStartOpacity = Number.isFinite(exitParsedOpacity) ? exitParsedOpacity : 1

    const enteringPriorAnim = animRefs.current.get(enteringPane.key)
    const enterPriorY = enteringPriorAnim ? getTranslateY(enteringNode) : null
    const enterParsedOpacity = enteringPriorAnim
      ? Number.parseFloat(window.getComputedStyle(enteringNode).opacity)
      : 0.65
    const enterPriorOpacity = Number.isFinite(enterParsedOpacity) ? enterParsedOpacity : 0.65

    // Measure natural heights before applying viewport clipping
    if (exitingNode) {
      exitingNode.style.height = ''
      exitingNode.style.overflow = ''
    }
    enteringNode.style.height = ''
    enteringNode.style.overflow = ''

    const exitingNaturalH = exitingNode ? exitingNode.offsetHeight : 0
    const enteringNaturalH = enteringNode.offsetHeight
    const stageTop = stageEl ? stageEl.getBoundingClientRect().top + 8 : 86
    const clipH = Math.max(360, Math.round(window.innerHeight - stageTop - 36))

    if (stageEl) {
      stageEl.style.height = `${Math.max(clipH, enteringNaturalH) + 16}px`
    }

    const enteringBoxH = Math.min(enteringNaturalH, clipH)
    if (enteringNaturalH > clipH) {
      enteringNode.style.height = `${enteringBoxH}px`
      enteringNode.style.overflow = 'hidden'
    }

    const availableExitH = Math.max(0, exitingNaturalH - savedExitScroll)
    const exitingBoxH = exitingNode ? Math.min(availableExitH || exitingNaturalH, clipH) : clipH
    if (exitingNode) {
      exitingNode.style.height = `${exitingBoxH}px`
      exitingNode.style.overflow = 'hidden'
      if (savedExitScroll > 0) {
        exitingNode.scrollTop = savedExitScroll
      }
    }

    const direction = enteringPane.direction

    if (exitingPane && exitingNode) {
      exitingPriorAnim?.cancel()
      const exitTargetY =
        direction === 'forward' ? clipH + PANE_GAP_PX : -(exitingBoxH + PANE_GAP_PX)

      const exitAnim = exitingNode.animate(
        [
          { transform: `translate3d(0, ${exitStartY}px, 0)`, opacity: exitStartOpacity },
          { opacity: Math.min(exitStartOpacity, 0.45), offset: 0.55 },
          { transform: `translate3d(0, ${exitTargetY}px, 0)`, opacity: 0 },
        ],
        {
          duration: SIDEBAR_TRANSITION_MS,
          easing: SIDEBAR_TRANSITION_EASING,
          fill: 'forwards',
        },
      )
      animRefs.current.set(exitingPane.key, exitAnim)
    }

    let enterStartY: number
    let enterStartOpacity: number

    if (enteringPriorAnim && enterPriorY !== null) {
      enterStartY = enterPriorY
      enterStartOpacity = enterPriorOpacity
    } else if (direction === 'forward') {
      const minGapStart = exitingNode
        ? exitStartY - enteringBoxH - PANE_GAP_PX
        : -(enteringBoxH + PANE_GAP_PX)
      enterStartY = Math.min(-(enteringBoxH + PANE_GAP_PX), minGapStart)
      enterStartOpacity = 0.65
    } else {
      const maxGapStart = exitingNode
        ? exitStartY + exitingBoxH + PANE_GAP_PX
        : clipH + PANE_GAP_PX
      enterStartY = Math.max(clipH + PANE_GAP_PX, maxGapStart)
      enterStartOpacity = 0.65
    }

    enteringPriorAnim?.cancel()
    const enterAnim = enteringNode.animate(
      [
        { transform: `translate3d(0, ${enterStartY}px, 0)`, opacity: enterStartOpacity },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ],
      {
        duration: SIDEBAR_TRANSITION_MS,
        easing: SIDEBAR_TRANSITION_EASING,
        fill: 'forwards',
      },
    )
    animRefs.current.set(enteringPane.key, enterAnim)

    enterAnim.onfinish = () => {
      if (seqRef.current !== seq) return
      clearStageStyles(stageRef.current, nodeRefs.current)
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
