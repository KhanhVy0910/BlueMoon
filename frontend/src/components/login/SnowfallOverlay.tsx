import { useEffect, useRef } from 'react'

type Flake = {
    x: number
    y: number
    r: number
    speedY: number
    driftAmp: number
    driftSpeed: number
    phase: number
    fillStyle: string
}

export function SnowfallOverlay({
    count = 95,
    maxDpr = 1.5,
    enabled = true,
    reducedMotion = false,
}: {
    count?: number
    maxDpr?: number
    enabled?: boolean
    reducedMotion?: boolean
}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)

    useEffect(() => {
        if (!enabled || reducedMotion) return
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let width = window.innerWidth
        let height = window.innerHeight
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
        const twoPi = Math.PI * 2

        const resize = () => {
            width = window.innerWidth
            height = window.innerHeight
            canvas.width = Math.floor(width * dpr)
            canvas.height = Math.floor(height * dpr)
            canvas.style.width = `${width}px`
            canvas.style.height = `${height}px`
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        }
        resize()

        const flakes: Flake[] = Array.from({ length: count }, () => {
            const opacity = 0.35 + Math.random() * 0.55
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                r: 1.2 + Math.random() * 2.8,
                speedY: 26 + Math.random() * 44,
                driftAmp: 12 + Math.random() * 22,
                driftSpeed: 0.6 + Math.random() * 1.1,
                phase: Math.random() * twoPi,
                fillStyle: `rgba(235, 248, 255, ${opacity.toFixed(2)})`,
            }
        })

        let rafId = 0
        let lastTime = performance.now()

        const render = (now: number) => {
            if (!document.hidden) {
                const dt = Math.min((now - lastTime) / 1000, 0.05)
                lastTime = now
                const elapsed = now / 1000

                ctx.clearRect(0, 0, width, height)

                for (let i = 0; i < flakes.length; i++) {
                    const f = flakes[i]
                    f.y += f.speedY * dt
                    const drawX = f.x + Math.sin(elapsed * f.driftSpeed + f.phase) * f.driftAmp

                    if (f.y > height + 8) {
                        f.y = -8
                        f.x = Math.random() * width
                    }

                    ctx.beginPath()
                    ctx.arc(drawX, f.y, f.r, 0, twoPi)
                    ctx.fillStyle = f.fillStyle
                    ctx.fill()
                }
            } else {
                lastTime = now
            }

            rafId = requestAnimationFrame(render)
        }

        rafId = requestAnimationFrame(render)
        window.addEventListener('resize', resize)

        return () => {
            cancelAnimationFrame(rafId)
            window.removeEventListener('resize', resize)
        }
    }, [count, maxDpr, enabled, reducedMotion])

    if (!enabled || reducedMotion) return null

    return (
        <canvas
            ref={canvasRef}
            className="bm-snowfall-canvas"
            aria-hidden="true"
        />
    )
}
