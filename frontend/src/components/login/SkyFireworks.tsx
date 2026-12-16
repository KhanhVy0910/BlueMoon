import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export type FireworkSpec = {
    id: number
    position: [number, number, number]
    paletteIndex: number
}

const PALETTES: readonly [string, string, string][] = [
    ['#E9F056', '#FF5C34', '#D7EFFF'], // Wasabi, Orange Topaze & Cool Blue
    ['#FF5C34', '#E9F056', '#AEB8A0'], // Orange Topaze, Wasabi & Vert Sauge
    ['#D7EFFF', '#E9F056', '#FF5C34'], // Cool Blue, Wasabi & Orange Topaze
]

function FireworkBurst({
    position,
    paletteIndex,
    onComplete,
}: {
    position: [number, number, number]
    paletteIndex: number
    onComplete: () => void
}) {
    const matRef = useRef<THREE.PointsMaterial>(null)
    const flashRef = useRef<THREE.Mesh>(null)
    const flashMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const ringRef = useRef<THREE.Mesh>(null)
    const ringMatRef = useRef<THREE.MeshBasicMaterial>(null)

    const startTimeRef = useRef<number | null>(null)
    const finishedRef = useRef(false)
    const onCompleteRef = useRef(onComplete)
    onCompleteRef.current = onComplete

    const particleCount = 72
    const duration = 1.65
    const palette = PALETTES[paletteIndex % PALETTES.length]

    const { geometry, velocities } = useMemo(() => {
        const positions = new Float32Array(particleCount * 3)
        const colors = new Float32Array(particleCount * 3)
        const vels: THREE.Vector3[] = []

        const c0 = new THREE.Color(palette[0])
        const c1 = new THREE.Color(palette[1])
        const c2 = new THREE.Color(palette[2])

        for (let i = 0; i < particleCount; i++) {
            // Fibonacci sphere distribution + slight jitter for clean round firework bloom
            const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount)
            const theta = Math.PI * (1 + Math.sqrt(5)) * i + (Math.random() - 0.5) * 0.25
            const dir = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            ).normalize()

            const speed = 3.2 + Math.random() * 2.6
            vels.push(dir.multiplyScalar(speed))

            const chosen = i % 3 === 0 ? c0 : i % 3 === 1 ? c1 : c2
            colors[i * 3] = chosen.r
            colors[i * 3 + 1] = chosen.g
            colors[i * 3 + 2] = chosen.b
        }

        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        return { geometry: geo, velocities: vels }
    }, [palette])

    useEffect(() => {
        return () => {
            geometry.dispose()
        }
    }, [geometry])

    useFrame((state) => {
        if (startTimeRef.current === null) {
            startTimeRef.current = state.clock.elapsedTime
        }

        const t = state.clock.elapsedTime - startTimeRef.current
        const progress = Math.min(t / duration, 1)

        // Air-drag expansion + gentle gravity droop
        const dragDist = (1 - Math.exp(-3.0 * t)) / 3.0
        const gravityY = -1.35 * t * t

        const posAttr = geometry.attributes.position as THREE.BufferAttribute
        const arr = posAttr.array as Float32Array

        for (let i = 0; i < velocities.length; i++) {
            const v = velocities[i]
            arr[i * 3] = v.x * dragDist
            arr[i * 3 + 1] = v.y * dragDist + gravityY
            arr[i * 3 + 2] = v.z * dragDist
        }
        posAttr.needsUpdate = true

        if (matRef.current) {
            // Hold bright during bloom, then fade gracefully
            matRef.current.opacity = progress < 0.3 ? 0.7 : Math.max(0, 0.7 - (progress - 0.3) / 0.7)
        }

        if (flashRef.current && flashMatRef.current) {
            const flashT = Math.min(t / 0.28, 1)
            flashRef.current.scale.setScalar(1 + flashT * 2.2)
            flashMatRef.current.opacity = (1 - flashT) * 0.55
        }

        if (ringRef.current && ringMatRef.current) {
            const ringT = Math.min(t / 0.65, 1)
            ringRef.current.quaternion.copy(state.camera.quaternion)
            ringRef.current.scale.setScalar(0.4 + ringT * 2.4)
            ringMatRef.current.opacity = (1 - ringT) * 0.35
        }

        if (progress >= 1 && !finishedRef.current) {
            finishedRef.current = true
            onCompleteRef.current()
        }
    })

    return (
        <group position={position}>
            <points geometry={geometry}>
                <pointsMaterial
                    ref={matRef}
                    size={0.16}
                    vertexColors
                    transparent
                    opacity={1}
                    sizeAttenuation
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </points>

            {/* Brief central ignition flash */}
            <mesh ref={flashRef}>
                <sphereGeometry args={[0.16, 12, 12]} />
                <meshBasicMaterial
                    ref={flashMatRef}
                    color={palette[0]}
                    transparent
                    opacity={0.9}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>

            {/* Expanding shockwave halo */}
            <mesh ref={ringRef} rotation={[0, 0, 0]}>
                <ringGeometry args={[0.55, 0.62, 32]} />
                <meshBasicMaterial
                    ref={ringMatRef}
                    color={palette[1]}
                    side={THREE.DoubleSide}
                    transparent
                    opacity={0.55}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
        </group>
    )
}

export function SkyFireworks({
    fireworks,
    onComplete,
}: {
    fireworks: FireworkSpec[]
    onComplete: (id: number) => void
}) {
    return (
        <group name="sky-fireworks">
            {fireworks.map((fw) => (
                <FireworkBurst
                    key={fw.id}
                    position={fw.position}
                    paletteIndex={fw.paletteIndex}
                    onComplete={() => onComplete(fw.id)}
                />
            ))}
        </group>
    )
}
