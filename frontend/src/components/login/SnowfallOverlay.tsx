import { useEffect, useRef } from 'react'

type FlakeKind = 'speck' | 'clump' | 'bokeh' | 'crystal'

type Flake = {
    kind: FlakeKind
    variant: number
    x: number
    y: number
    size: number
    opacity: number
    speedY: number
    windFactor: number
    driftAmp: number
    driftSpeed: number
    phase: number
    rotation: number
    rotSpeed: number
    tintGray: number
}

function createOffscreenCanvas(pxSize: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
    const c = document.createElement('canvas')
    c.width = pxSize
    c.height = pxSize
    const ctx = c.getContext('2d')
    if (!ctx) return null
    return [c, ctx]
}

function buildClumpSprites(): HTMLCanvasElement[] {
    const sprites: HTMLCanvasElement[] = []
    const size = 40
    const half = size / 2
    const recipes = [
        [
            { dx: 0, dy: 0, r: 9.5, a: 0.92 },
            { dx: -5.5, dy: -2.5, r: 6.2, a: 0.78 },
            { dx: 5.5, dy: 1.5, r: 5.8, a: 0.72 },
            { dx: 1.2, dy: -6, r: 4.5, a: 0.64 },
        ],
        [
            { dx: -1.5, dy: 0.5, r: 8.8, a: 0.9 },
            { dx: 5.2, dy: -3.2, r: 5.5, a: 0.75 },
            { dx: -4.8, dy: 4.5, r: 4.8, a: 0.68 },
            { dx: 3.5, dy: 4.2, r: 4.2, a: 0.62 },
        ],
        [
            { dx: 0.5, dy: -1, r: 8.5, a: 0.92 },
            { dx: -6, dy: 1.5, r: 5.2, a: 0.74 },
            { dx: 5.8, dy: 2.2, r: 5.0, a: 0.74 },
            { dx: -1.5, dy: -6.5, r: 4.4, a: 0.65 },
        ],
    ]

    for (const lobes of recipes) {
        const res = createOffscreenCanvas(size)
        if (!res) continue
        const [canvas, ctx] = res
        for (const lobe of lobes) {
            const cx = half + lobe.dx
            const cy = half + lobe.dy
            const grad = ctx.createRadialGradient(cx, cy, lobe.r * 0.12, cx, cy, lobe.r)
            grad.addColorStop(0, `rgba(255, 255, 255, ${lobe.a})`)
            grad.addColorStop(0.58, `rgba(216, 212, 227, ${lobe.a * 0.72})`)
            grad.addColorStop(1, 'rgba(216, 212, 227, 0)')
            ctx.fillStyle = grad
            ctx.beginPath()
            ctx.arc(cx, cy, lobe.r, 0, Math.PI * 2)
            ctx.fill()
        }
        sprites.push(canvas)
    }
    return sprites
}

function buildBokehSprites(): HTMLCanvasElement[] {
    const sprites: HTMLCanvasElement[] = []
    const size = 84
    const half = size / 2
    const recipes = [
        [
            { dx: 0, dy: 0, r: 34, a: 0.62 },
            { dx: -5, dy: 3, r: 22, a: 0.34 },
            { dx: 6, dy: -4, r: 20, a: 0.3 },
        ],
        [
            { dx: 0, dy: 0, r: 32, a: 0.58 },
            { dx: 4, dy: 5, r: 21, a: 0.36 },
            { dx: -6, dy: -3, r: 19, a: 0.28 },
        ],
    ]

    for (const layers of recipes) {
        const res = createOffscreenCanvas(size)
        if (!res) continue
        const [canvas, ctx] = res
        for (const layer of layers) {
            const cx = half + layer.dx
            const cy = half + layer.dy
            const grad = ctx.createRadialGradient(cx, cy, layer.r * 0.1, cx, cy, layer.r)
            grad.addColorStop(0, `rgba(255, 255, 255, ${layer.a})`)
            grad.addColorStop(0.45, `rgba(255, 255, 255, ${layer.a * 0.68})`)
            grad.addColorStop(0.78, `rgba(216, 212, 227, ${layer.a * 0.25})`)
            grad.addColorStop(1, 'rgba(216, 212, 227, 0)')
            ctx.fillStyle = grad
            ctx.beginPath()
            ctx.arc(cx, cy, layer.r, 0, Math.PI * 2)
            ctx.fill()
        }
        sprites.push(canvas)
    }
    return sprites
}

function buildCrystalSprites(): HTMLCanvasElement[] {
    const sprites: HTMLCanvasElement[] = []
    const size = 72
    const half = size / 2
    const armLen = 27

    const drawBaseStyle = (ctx: CanvasRenderingContext2D, variant: number) => {
        ctx.translate(half, half)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)'
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.shadowColor = 'rgba(255, 255, 255, 0.45)'
        ctx.shadowBlur = 3

        if (variant === 0) {
            // Classic dendritic 6-branch crystal
            ctx.lineWidth = 2.1
            for (let i = 0; i < 6; i++) {
                ctx.save()
                ctx.rotate((i * Math.PI) / 3)
                ctx.beginPath()
                ctx.moveTo(0, 0)
                ctx.lineTo(0, -armLen)
                ctx.stroke()

                // Two chevron branch pairs
                for (const [dist, len] of [
                    [11, 7.5],
                    [19.5, 5.5],
                ]) {
                    ctx.beginPath()
                    ctx.moveTo(0, -dist)
                    ctx.lineTo(-len * 0.72, -dist - len * 0.72)
                    ctx.moveTo(0, -dist)
                    ctx.lineTo(len * 0.72, -dist - len * 0.72)
                    ctx.stroke()
                }
                ctx.restore()
            }
            // Delicate center hexagon
            ctx.lineWidth = 1.5
            ctx.beginPath()
            for (let i = 0; i < 6; i++) {
                const a = (i * Math.PI) / 3
                const px = Math.sin(a) * 5.2
                const py = -Math.cos(a) * 5.2
                if (i === 0) ctx.moveTo(px, py)
                else ctx.lineTo(px, py)
            }
            ctx.closePath()
            ctx.stroke()
        } else if (variant === 1) {
            // Fern-like stellar crystal with fine side needles & diamond tips
            ctx.lineWidth = 1.9
            for (let i = 0; i < 6; i++) {
                ctx.save()
                ctx.rotate((i * Math.PI) / 3)
                ctx.beginPath()
                ctx.moveTo(0, 0)
                ctx.lineTo(0, -armLen)
                ctx.stroke()

                ctx.lineWidth = 1.5
                for (const [dist, len] of [
                    [8.5, 5.2],
                    [14.5, 7.2],
                    [20.5, 4.4],
                ]) {
                    ctx.beginPath()
                    ctx.moveTo(0, -dist)
                    ctx.lineTo(-len * 0.78, -dist - len * 0.58)
                    ctx.moveTo(0, -dist)
                    ctx.lineTo(len * 0.78, -dist - len * 0.58)
                    ctx.stroke()
                }

                // Small diamond tip
                ctx.beginPath()
                ctx.moveTo(0, -armLen - 2.2)
                ctx.lineTo(2.1, -armLen + 0.5)
                ctx.lineTo(0, -armLen + 3)
                ctx.lineTo(-2.1, -armLen + 0.5)
                ctx.closePath()
                ctx.fill()
                ctx.restore()
            }
        } else {
            // Stellar plate crystal with inner hex ring & mid-arm forks
            ctx.lineWidth = 2.0
            for (let i = 0; i < 6; i++) {
                ctx.save()
                ctx.rotate((i * Math.PI) / 3)
                ctx.beginPath()
                ctx.moveTo(0, 0)
                ctx.lineTo(0, -armLen + 1)
                ctx.stroke()

                ctx.lineWidth = 1.6
                ctx.beginPath()
                ctx.moveTo(0, -16)
                ctx.lineTo(-5.8, -21.2)
                ctx.moveTo(0, -16)
                ctx.lineTo(5.8, -21.2)
                ctx.stroke()

                ctx.beginPath()
                ctx.arc(0, -armLen + 1, 1.8, 0, Math.PI * 2)
                ctx.fill()
                ctx.restore()
            }

            ctx.lineWidth = 1.7
            ctx.beginPath()
            for (let i = 0; i < 6; i++) {
                const a = (i * Math.PI) / 3 + Math.PI / 6
                const px = Math.sin(a) * 9
                const py = -Math.cos(a) * 9
                if (i === 0) ctx.moveTo(px, py)
                else ctx.lineTo(px, py)
            }
            ctx.closePath()
            ctx.stroke()
        }
    }

    for (let variant = 0; variant < 3; variant++) {
        const res = createOffscreenCanvas(size)
        if (!res) continue
        const [canvas, ctx] = res
        drawBaseStyle(ctx, variant)
        sprites.push(canvas)
    }
    return sprites
}

function pickFlakeKind(index: number, total: number): FlakeKind {
    // Minority (~11%) intact crystalline snowflakes; majority organic specks, clumps, and bokeh
    const ratio = (index + 0.5) / total
    if (ratio < 0.54) return 'speck'
    if (ratio < 0.80) return 'clump'
    if (ratio < 0.89) return 'bokeh'
    return 'crystal'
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

        const clumpSprites = buildClumpSprites()
        const bokehSprites = buildBokehSprites()
        const crystalSprites = buildCrystalSprites()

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

        const createFlake = (index: number): Flake => {
            const kind = pickFlakeKind(index, count)
            const x = Math.random() * width
            const y = Math.random() * height

            if (kind === 'speck') {
                return {
                    kind,
                    variant: 0,
                    x,
                    y,
                    size: 0.9 + Math.random() * 1.25,
                    opacity: 0.52 + Math.random() * 0.44,
                    speedY: 48 + Math.random() * 34,
                    windFactor: 0.28 + Math.random() * 0.08,
                    driftAmp: 4 + Math.random() * 7,
                    driftSpeed: 0.45 + Math.random() * 0.75,
                    phase: Math.random() * twoPi,
                    rotation: 0,
                    rotSpeed: 0,
                    tintGray: 235 + Math.floor(Math.random() * 20),
                }
            }

            if (kind === 'clump') {
                return {
                    kind,
                    variant: Math.floor(Math.random() * Math.max(1, clumpSprites.length)),
                    x,
                    y,
                    size: 6 + Math.random() * 6,
                    opacity: 0.68 + Math.random() * 0.3,
                    speedY: 88 + Math.random() * 50,
                    windFactor: 0.32 + Math.random() * 0.1,
                    driftAmp: 8 + Math.random() * 12,
                    driftSpeed: 0.55 + Math.random() * 0.85,
                    phase: Math.random() * twoPi,
                    rotation: Math.random() * twoPi,
                    rotSpeed: (Math.random() - 0.5) * 2.0,
                    tintGray: 255,
                }
            }

            if (kind === 'bokeh') {
                return {
                    kind,
                    variant: Math.floor(Math.random() * Math.max(1, bokehSprites.length)),
                    x,
                    y,
                    size: 22 + Math.random() * 20,
                    opacity: 0.28 + Math.random() * 0.28,
                    speedY: 148 + Math.random() * 64,
                    windFactor: 0.36 + Math.random() * 0.1,
                    driftAmp: 12 + Math.random() * 16,
                    driftSpeed: 0.4 + Math.random() * 0.6,
                    phase: Math.random() * twoPi,
                    rotation: Math.random() * twoPi,
                    rotSpeed: (Math.random() - 0.5) * 0.45,
                    tintGray: 255,
                }
            }

            // Minority intact crystalline snowflakes (3 variants)
            return {
                kind: 'crystal',
                variant: index % Math.max(1, crystalSprites.length),
                x,
                y,
                size: 12 + Math.random() * 9,
                opacity: 0.64 + Math.random() * 0.28,
                speedY: 96 + Math.random() * 52,
                windFactor: 0.33 + Math.random() * 0.09,
                driftAmp: 10 + Math.random() * 14,
                driftSpeed: 0.5 + Math.random() * 0.7,
                phase: Math.random() * twoPi,
                rotation: Math.random() * twoPi,
                rotSpeed: (Math.random() - 0.5) * 1.15,
                tintGray: 255,
            }
        }

        const flakes: Flake[] = Array.from({ length: count }, (_, i) => createFlake(i))

        let rafId = 0
        let lastTime = performance.now()

        const render = (now: number) => {
            if (!document.hidden) {
                const dt = Math.min((now - lastTime) / 1000, 0.05)
                lastTime = now
                const elapsed = now / 1000
                const windGust = 1 + Math.sin(elapsed * 0.28) * 0.14

                ctx.clearRect(0, 0, width, height)

                for (let i = 0; i < flakes.length; i++) {
                    const f = flakes[i]
                    f.y += f.speedY * dt
                    f.x += f.speedY * f.windFactor * windGust * dt
                    f.rotation += f.rotSpeed * dt

                    const swayX = Math.sin(elapsed * f.driftSpeed + f.phase) * f.driftAmp
                    const drawX = f.x + swayX
                    const margin = f.size + 24

                    if (f.y > height + margin) {
                        f.y = -margin
                        f.x = Math.random() * (width + margin) - margin * 0.5
                    } else if (f.x - f.driftAmp > width + margin) {
                        f.x = -margin
                        f.y = Math.random() * height
                    }

                    if (f.kind === 'speck') {
                        ctx.beginPath()
                        ctx.arc(drawX, f.y, f.size, 0, twoPi)
                        ctx.fillStyle = `rgba(${f.tintGray}, ${f.tintGray}, ${f.tintGray}, ${f.opacity.toFixed(2)})`
                        ctx.fill()
                        continue
                    }

                    const sprite =
                        f.kind === 'clump'
                            ? clumpSprites[f.variant]
                            : f.kind === 'bokeh'
                              ? bokehSprites[f.variant]
                              : crystalSprites[f.variant]

                    if (!sprite) continue

                    ctx.save()
                    ctx.globalAlpha = f.opacity
                    ctx.translate(drawX, f.y)
                    if (f.rotation !== 0) ctx.rotate(f.rotation)
                    const halfDraw = f.size / 2
                    ctx.drawImage(sprite, -halfDraw, -halfDraw, f.size, f.size)
                    ctx.restore()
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
