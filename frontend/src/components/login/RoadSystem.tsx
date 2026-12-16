import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

type SegmentTransform = {
    position: [number, number, number]
    scale: [number, number, number]
    rotationY?: number
}

function createAsphaltTexture(snowEnabled: boolean, lightsOn = false): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (ctx) {
        ctx.fillStyle = lightsOn ? '#8FA5BD' : '#0B1426'
        ctx.fillRect(0, 0, 256, 256)
        for (let i = 0; i < 3200; i++) {
            const x = Math.random() * 256
            const y = Math.random() * 256
            const v = lightsOn ? 80 + Math.floor(Math.random() * 34) : 14 + Math.floor(Math.random() * 24)
            ctx.fillStyle = `rgba(${v}, ${v + 12}, ${v + 20}, ${lightsOn ? 0.3 : 0.42})`
            ctx.fillRect(x, y, 1.5, 1.5)
        }
        if (snowEnabled) {
            // Very light powdery snow wisps & frost specks on asphalt
            for (let i = 0; i < 420; i++) {
                const x = Math.random() * 256
                const y = Math.random() * 256
                const a = 0.06 + Math.random() * 0.1
                ctx.fillStyle = `rgba(216, 212, 227, ${a.toFixed(2)})`
                ctx.fillRect(x, y, 1.4, 1.4)
            }
            for (let i = 0; i < 14; i++) {
                const x = Math.random() * 256
                const y = Math.random() * 256
                const r = 10 + Math.random() * 22
                const grad = ctx.createRadialGradient(x, y, 1, x, y, r)
                grad.addColorStop(0, 'rgba(216, 212, 227, 0.09)')
                grad.addColorStop(1, 'rgba(216, 212, 227, 0)')
                ctx.fillStyle = grad
                ctx.beginPath()
                ctx.arc(x, y, r, 0, Math.PI * 2)
                ctx.fill()
            }
        }
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(24, 4)
    return texture
}

function createPaverTexture(snowEnabled: boolean, lightsOn = false): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (ctx) {
        ctx.fillStyle = lightsOn ? '#B4C8DC' : '#0B1426'
        ctx.fillRect(0, 0, 256, 256)
        ctx.strokeStyle = lightsOn
            ? 'rgba(80, 105, 138, 0.34)'
            : snowEnabled
                ? 'rgba(216, 212, 227, 0.24)'
                : 'rgba(43, 42, 58, 0.55)'
        ctx.lineWidth = 2
        const step = 32
        for (let x = 0; x <= 256; x += step) {
            ctx.beginPath()
            ctx.moveTo(x, 0)
            ctx.lineTo(x, 256)
            ctx.stroke()
        }
        for (let y = 0; y <= 256; y += step) {
            ctx.beginPath()
            ctx.moveTo(0, y)
            ctx.lineTo(256, y)
            ctx.stroke()
        }
        if (snowEnabled) {
            for (let i = 0; i < 18; i++) {
                const x = Math.random() * 256
                const y = Math.random() * 256
                const r = 14 + Math.random() * 26
                const grad = ctx.createRadialGradient(x, y, 2, x, y, r)
                grad.addColorStop(0, 'rgba(216, 212, 227, 0.16)')
                grad.addColorStop(1, 'rgba(216, 212, 227, 0)')
                ctx.fillStyle = grad
                ctx.beginPath()
                ctx.arc(x, y, r, 0, Math.PI * 2)
                ctx.fill()
            }
        }
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(16, 4)
    return texture
}

export function createPatchySnowTexture(alphaScale = 1): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (ctx) {
        ctx.clearRect(0, 0, 256, 256)
        for (let i = 0; i < 36; i++) {
            const x = Math.random() * 256
            const y = Math.random() * 256
            const r = 14 + Math.random() * 34
            const a = (0.14 + Math.random() * 0.22) * alphaScale
            const grad = ctx.createRadialGradient(x, y, 2, x, y, r)
            grad.addColorStop(0, `rgba(216, 212, 227, ${a.toFixed(2)})`)
            grad.addColorStop(0.6, `rgba(216, 212, 227, ${(a * 0.5).toFixed(2)})`)
            grad.addColorStop(1, 'rgba(216, 212, 227, 0)')
            ctx.fillStyle = grad
            ctx.beginPath()
            ctx.arc(x, y, r, 0, Math.PI * 2)
            ctx.fill()
        }
        for (let i = 0; i < 550; i++) {
            const x = Math.random() * 256
            const y = Math.random() * 256
            const a = (0.1 + Math.random() * 0.18) * alphaScale
            ctx.fillStyle = `rgba(216, 212, 227, ${a.toFixed(2)})`
            ctx.fillRect(x, y, 1.5, 1.5)
        }
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    return texture
}

function createCurbSnowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (ctx) {
        ctx.clearRect(0, 0, 256, 64)
        // Soft edge powder hugging the curb (top edge of texture -> fades inward)
        const grad = ctx.createLinearGradient(0, 0, 0, 64)
        grad.addColorStop(0, 'rgba(216, 212, 227, 0.36)')
        grad.addColorStop(0.35, 'rgba(216, 212, 227, 0.16)')
        grad.addColorStop(1, 'rgba(216, 212, 227, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 256, 64)

        for (let i = 0; i < 40; i++) {
            const x = Math.random() * 256
            const y = Math.random() * 26
            const r = 6 + Math.random() * 14
            const g = ctx.createRadialGradient(x, y, 1, x, y, r)
            g.addColorStop(0, 'rgba(255, 255, 255, 0.28)')
            g.addColorStop(1, 'rgba(255, 255, 255, 0)')
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.arc(x, y, r, 0, Math.PI * 2)
            ctx.fill()
        }
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.repeat.set(8, 1)
    return texture
}

export function RoadSystem({
    snowEnabled = true,
    lightsOn = false,
}: {
    snowEnabled?: boolean
    lightsOn?: boolean
}) {
    const whiteMarkingsRef = useRef<THREE.InstancedMesh>(null)
    const amberMarkingsRef = useRef<THREE.InstancedMesh>(null)

    const asphaltTexture = useMemo(
        () => createAsphaltTexture(snowEnabled, lightsOn),
        [snowEnabled, lightsOn]
    )
    const paverTexture = useMemo(
        () => createPaverTexture(snowEnabled, lightsOn),
        [snowEnabled, lightsOn]
    )
    const curbSnowTexture = useMemo(() => (snowEnabled ? createCurbSnowTexture() : null), [snowEnabled])
    const plazaSnowTexture = useMemo(
        () => (snowEnabled ? createPatchySnowTexture(0.85) : null),
        [snowEnabled]
    )

    useEffect(() => {
        return () => {
            asphaltTexture.dispose()
            paverTexture.dispose()
            curbSnowTexture?.dispose()
            plazaSnowTexture?.dispose()
        }
    }, [asphaltTexture, paverTexture, curbSnowTexture, plazaSnowTexture])

    const { whiteMarkings, amberMarkings } = useMemo(() => {
        const white: SegmentTransform[] = []
        const amber: SegmentTransform[] = []

        const markY = -0.027

        // Main Front Boulevard (z = 4.6) amber center double-dashed line
        for (let x = -40; x <= 40; x += 1.6) {
            // Leave intersections clear
            if (Math.abs(x - -8.4) < 1.5 || Math.abs(x - 8.8) < 1.5) continue
            amber.push(
                { position: [x, markY, 4.55], scale: [0.85, 0.004, 0.045] },
                { position: [x, markY, 4.65], scale: [0.85, 0.004, 0.045] }
            )
        }

        // Main Front Boulevard edge lines
        white.push(
            { position: [-23.7, markY, 3.42], scale: [28.6, 0.004, 0.04] },
            { position: [0.2, markY, 3.42], scale: [15.2, 0.004, 0.04] },
            { position: [24.2, markY, 3.42], scale: [28.8, 0.004, 0.04] },
            { position: [-23.7, markY, 5.78], scale: [28.6, 0.004, 0.04] },
            { position: [0.2, markY, 5.78], scale: [15.2, 0.004, 0.04] },
            { position: [24.2, markY, 5.78], scale: [28.8, 0.004, 0.04] }
        )

        // Rear Service Street (z = -5.2) dashed center line
        for (let x = -38; x <= 38; x += 1.8) {
            if (Math.abs(x - -8.4) < 1.4 || Math.abs(x - 8.8) < 1.4) continue
            amber.push({ position: [x, markY, -5.2], scale: [0.85, 0.004, 0.045] })
        }

        // North-South Cross Streets (x = -8.4 and x = 8.8) dashed center lines
        const crossZSegments = [
            [-36, -6.8],
            [-3.6, 2.4],
            [6.8, 28],
        ]
        for (const cx of [-8.4, 8.8]) {
            for (const [zStart, zEnd] of crossZSegments) {
                for (let z = zStart; z <= zEnd; z += 1.6) {
                    amber.push({ position: [cx, markY, z], scale: [0.045, 0.004, 0.8] })
                }
            }
        }

        // Pedestrian Crosswalks across Main Boulevard at intersections (x = -6.9 and x = 7.3)
        // and near the Apartment Entrance pedestrian crossing (x = -2.35 and x = 2.95)
        const crosswalkXs = [-6.9, -2.35, 2.95, 7.3]
        for (const cx of crosswalkXs) {
            for (let z = 3.55; z <= 5.65; z += 0.35) {
                white.push({ position: [cx, markY, z], scale: [0.65, 0.004, 0.16] })
            }
        }

        // Stop lines before intersections on Main Boulevard
        white.push(
            { position: [-6.35, markY, 3.95], scale: [0.08, 0.004, 1.05] },
            { position: [-10.0, markY, 5.25], scale: [0.08, 0.004, 1.05] },
            { position: [6.75, markY, 5.25], scale: [0.08, 0.004, 1.05] },
            { position: [10.4, markY, 3.95], scale: [0.08, 0.004, 1.05] }
        )

        // Pedestrian Crosswalks across Left & Right Cross Streets at front avenue
        for (const cx of [-8.4, 8.8]) {
            for (const cz of [2.9, 6.3]) {
                for (let xOff = -0.72; xOff <= 0.72; xOff += 0.28) {
                    white.push({ position: [cx + xOff, markY, cz], scale: [0.14, 0.004, 0.55] })
                }
            }
        }

        return { whiteMarkings: white, amberMarkings: amber }
    }, [])

    useLayoutEffect(() => {
        const dummy = new THREE.Object3D()

        if (whiteMarkingsRef.current) {
            whiteMarkings.forEach((m, i) => {
                dummy.position.set(...m.position)
                dummy.rotation.set(0, m.rotationY ?? 0, 0)
                dummy.scale.set(...m.scale)
                dummy.updateMatrix()
                whiteMarkingsRef.current!.setMatrixAt(i, dummy.matrix)
            })
            whiteMarkingsRef.current.instanceMatrix.needsUpdate = true
        }

        if (amberMarkingsRef.current) {
            amberMarkings.forEach((m, i) => {
                dummy.position.set(...m.position)
                dummy.rotation.set(0, m.rotationY ?? 0, 0)
                dummy.scale.set(...m.scale)
                dummy.updateMatrix()
                amberMarkingsRef.current!.setMatrixAt(i, dummy.matrix)
            })
            amberMarkingsRef.current.instanceMatrix.needsUpdate = true
        }
    }, [whiteMarkings, amberMarkings])

    return (
        <group name="road-system">
            {/* Complex Central Plaza Slab (top flush at y = 0 under all 4 buildings) */}
            <mesh position={[0.2, -0.02, -0.4]} receiveShadow>
                <boxGeometry args={[13.8, 0.04, 5.8]} />
                <meshStandardMaterial
                    color="#0B1426"
                    map={paverTexture}
                    roughness={0.78}
                    metalness={0.1}
                />
            </mesh>

            {/* Main Front Boulevard Asphalt (z = 4.6, width 2.6) */}
            <mesh position={[0, -0.04, 4.6]} receiveShadow>
                <boxGeometry args={[92, 0.02, 2.6]} />
                <meshStandardMaterial
                    color="#0B1426"
                    map={asphaltTexture}
                    roughness={0.56}
                    metalness={0.14}
                />
            </mesh>

            {/* Rear Service Street Asphalt (z = -5.2, width 1.8) */}
            <mesh position={[0, -0.04, -5.2]} receiveShadow>
                <boxGeometry args={[92, 0.02, 1.8]} />
                <meshStandardMaterial
                    color="#0B1426"
                    map={asphaltTexture}
                    roughness={0.62}
                    metalness={0.1}
                />
            </mesh>

            {/* Left & Right Cross Streets (segmented to prevent intersection Z-fighting) */}
            {[-8.4, 8.8].map((cx) => (
                <group key={cx}>
                    <mesh position={[cx, -0.04, -24.1]} receiveShadow>
                        <boxGeometry args={[2.0, 0.02, 36.0]} />
                        <meshStandardMaterial
                            color="#0B1426"
                            roughness={0.58}
                            metalness={0.12}
                        />
                    </mesh>
                    <mesh position={[cx, -0.04, -0.5]} receiveShadow>
                        <boxGeometry args={[2.0, 0.02, 7.6]} />
                        <meshStandardMaterial
                            color="#0B1426"
                            roughness={0.56}
                            metalness={0.14}
                        />
                    </mesh>
                    <mesh position={[cx, -0.04, 18.9]} receiveShadow>
                        <boxGeometry args={[2.0, 0.02, 26.0]} />
                        <meshStandardMaterial
                            color="#0B1426"
                            roughness={0.58}
                            metalness={0.12}
                        />
                    </mesh>
                </group>
            ))}

            {/* Inner Front Sidewalk (complex side, split around entrance driveway x: [-0.65, 1.35]) */}
            <mesh position={[-4.025, -0.005, 2.9]} receiveShadow>
                <boxGeometry args={[6.75, 0.05, 0.8]} />
                <meshStandardMaterial color="#1B335C" map={paverTexture} roughness={0.75} metalness={0.08} />
            </mesh>
            <mesh position={[4.575, -0.005, 2.9]} receiveShadow>
                <boxGeometry args={[6.45, 0.05, 0.8]} />
                <meshStandardMaterial color="#1B335C" map={paverTexture} roughness={0.75} metalness={0.08} />
            </mesh>

            {/* Inner Front Sidewalk Curbs */}
            <mesh position={[-4.025, -0.002, 3.28]} receiveShadow>
                <boxGeometry args={[6.75, 0.056, 0.08]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>
            <mesh position={[4.575, -0.002, 3.28]} receiveShadow>
                <boxGeometry args={[6.45, 0.056, 0.08]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>

            {/* Driveway curb returns at entrance opening */}
            <mesh position={[-0.65, -0.002, 2.9]} receiveShadow>
                <boxGeometry args={[0.08, 0.056, 0.84]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>
            <mesh position={[1.35, -0.002, 2.9]} receiveShadow>
                <boxGeometry args={[0.08, 0.056, 0.84]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>

            {/* Outer Front Sidewalk (across the Main Boulevard, z: [5.9, 6.9]) */}
            <mesh position={[0.2, -0.005, 6.4]} receiveShadow>
                <boxGeometry args={[15.2, 0.05, 1.0]} />
                <meshStandardMaterial color="#1B335C" map={paverTexture} roughness={0.76} metalness={0.08} />
            </mesh>
            <mesh position={[0.2, -0.002, 5.94]} receiveShadow>
                <boxGeometry args={[15.2, 0.056, 0.08]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>

            {/* Extended outer avenue sidewalks left & right of intersections */}
            <mesh position={[-25.4, -0.005, 2.9]} receiveShadow>
                <boxGeometry args={[32.0, 0.05, 0.8]} />
                <meshStandardMaterial color="#0B1426" roughness={0.8} />
            </mesh>
            <mesh position={[25.8, -0.005, 2.9]} receiveShadow>
                <boxGeometry args={[32.0, 0.05, 0.8]} />
                <meshStandardMaterial color="#0B1426" roughness={0.8} />
            </mesh>
            <mesh position={[-25.4, -0.005, 6.4]} receiveShadow>
                <boxGeometry args={[32.0, 0.05, 1.0]} />
                <meshStandardMaterial color="#0B1426" roughness={0.8} />
            </mesh>
            <mesh position={[25.8, -0.005, 6.4]} receiveShadow>
                <boxGeometry args={[32.0, 0.05, 1.0]} />
                <meshStandardMaterial color="#0B1426" roughness={0.8} />
            </mesh>

            {/* Left, Right & Rear Complex Perimeter Sidewalks & Curbs */}
            <mesh position={[-7.05, -0.005, -0.5]} receiveShadow>
                <boxGeometry args={[0.7, 0.05, 7.6]} />
                <meshStandardMaterial color="#1B335C" roughness={0.76} />
            </mesh>
            <mesh position={[-7.36, -0.002, -0.5]} receiveShadow>
                <boxGeometry args={[0.08, 0.056, 7.6]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>

            <mesh position={[7.45, -0.005, -0.5]} receiveShadow>
                <boxGeometry args={[0.7, 0.05, 7.6]} />
                <meshStandardMaterial color="#1B335C" roughness={0.76} />
            </mesh>
            <mesh position={[7.76, -0.002, -0.5]} receiveShadow>
                <boxGeometry args={[0.08, 0.056, 7.6]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>

            <mesh position={[0.2, -0.005, -3.8]} receiveShadow>
                <boxGeometry args={[14.2, 0.05, 1.0]} />
                <meshStandardMaterial color="#1B335C" roughness={0.76} />
            </mesh>
            <mesh position={[0.2, -0.002, -4.26]} receiveShadow>
                <boxGeometry args={[14.2, 0.056, 0.08]} />
                <meshStandardMaterial color="#1B335C" roughness={0.6} />
            </mesh>

            {/* Surrounding City Block Ground Pads (adds urban block cohesion) */}
            <mesh position={[0.2, -0.025, 13.4]} receiveShadow>
                <boxGeometry args={[15.2, 0.03, 13.0]} />
                <meshStandardMaterial color="#0B1426" roughness={0.9} />
            </mesh>
            <mesh position={[-21.4, -0.025, 13.4]} receiveShadow>
                <boxGeometry args={[24.0, 0.03, 13.0]} />
                <meshStandardMaterial color="#0B1426" roughness={0.9} />
            </mesh>
            <mesh position={[21.8, -0.025, 13.4]} receiveShadow>
                <boxGeometry args={[24.0, 0.03, 13.0]} />
                <meshStandardMaterial color="#0B1426" roughness={0.9} />
            </mesh>

            {/* Instanced White Road Markings (edge lines, crosswalks, stop bars) */}
            <instancedMesh
                ref={whiteMarkingsRef}
                args={[undefined, undefined, whiteMarkings.length]}
            >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    color="#4C8FD9"
                    roughness={0.5}
                    emissive="#234A7C"
                    emissiveIntensity={0.22}
                />
            </instancedMesh>

            {/* Instanced Warm Amber Center Divider Markings */}
            <instancedMesh
                ref={amberMarkingsRef}
                args={[undefined, undefined, amberMarkings.length]}
            >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    color="#1B335C"
                    roughness={0.45}
                    emissive="#929DB0"
                    emissiveIntensity={0.35}
                />
            </instancedMesh>

            {/* Light Snow Dusting along Road Edges, Sidewalks & Plaza */}
            {snowEnabled && curbSnowTexture && plazaSnowTexture ? (
                <group name="road-snow-dusting">
                    {/* Main Front Boulevard curb-hugging snow wisps */}
                    {[
                        [-23.7, 28.6],
                        [0.2, 15.2],
                        [24.2, 28.8],
                    ].map(([cx, len]) => (
                        <group key={`front-curb-snow-${cx}`}>
                            <mesh
                                rotation={[-Math.PI / 2, 0, 0]}
                                position={[cx, -0.025, 3.55]}
                            >
                                <planeGeometry args={[len, 0.5]} />
                                <meshStandardMaterial
                                    map={curbSnowTexture}
                                    transparent
                                    opacity={0.78}
                                    roughness={0.95}
                                    depthWrite={false}
                                    polygonOffset
                                    polygonOffsetFactor={-1}
                                />
                            </mesh>
                            <mesh
                                rotation={[-Math.PI / 2, 0, Math.PI]}
                                position={[cx, -0.025, 5.65]}
                            >
                                <planeGeometry args={[len, 0.5]} />
                                <meshStandardMaterial
                                    map={curbSnowTexture}
                                    transparent
                                    opacity={0.78}
                                    roughness={0.95}
                                    depthWrite={false}
                                    polygonOffset
                                    polygonOffsetFactor={-1}
                                />
                            </mesh>
                        </group>
                    ))}

                    {/* Rear Service Street curb-hugging snow wisps */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, -4.48]}>
                        <planeGeometry args={[76, 0.42]} />
                        <meshStandardMaterial
                            map={curbSnowTexture}
                            transparent
                            opacity={0.65}
                            roughness={0.95}
                            depthWrite={false}
                            polygonOffset
                            polygonOffsetFactor={-1}
                        />
                    </mesh>
                    <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[0, -0.025, -5.92]}>
                        <planeGeometry args={[76, 0.42]} />
                        <meshStandardMaterial
                            map={curbSnowTexture}
                            transparent
                            opacity={0.65}
                            roughness={0.95}
                            depthWrite={false}
                            polygonOffset
                            polygonOffsetFactor={-1}
                        />
                    </mesh>

                    {/* Subtle patchy snow dusting across Central Plaza & Sidewalks */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.002, -0.4]}>
                        <planeGeometry args={[13.6, 5.6]} />
                        <meshStandardMaterial
                            map={plazaSnowTexture}
                            transparent
                            opacity={0.68}
                            roughness={0.96}
                            depthWrite={false}
                            polygonOffset
                            polygonOffsetFactor={-1}
                        />
                    </mesh>
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.022, 6.4]}>
                        <planeGeometry args={[15.0, 0.96]} />
                        <meshStandardMaterial
                            map={plazaSnowTexture}
                            transparent
                            opacity={0.65}
                            roughness={0.96}
                            depthWrite={false}
                            polygonOffset
                            polygonOffsetFactor={-1}
                        />
                    </mesh>
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.025, 0.022, 2.9]}>
                        <planeGeometry args={[6.65, 0.74]} />
                        <meshStandardMaterial
                            map={plazaSnowTexture}
                            transparent
                            opacity={0.65}
                            roughness={0.96}
                            depthWrite={false}
                            polygonOffset
                            polygonOffsetFactor={-1}
                        />
                    </mesh>
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4.575, 0.022, 2.9]}>
                        <planeGeometry args={[6.35, 0.74]} />
                        <meshStandardMaterial
                            map={plazaSnowTexture}
                            transparent
                            opacity={0.65}
                            roughness={0.96}
                            depthWrite={false}
                            polygonOffset
                            polygonOffsetFactor={-1}
                        />
                    </mesh>
                </group>
            ) : null}
        </group>
    )
}
