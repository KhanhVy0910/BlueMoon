import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

type VehicleSpec = {
    axis: 'x' | 'z'
    laneCoord: number
    direction: 1 | -1
    speed: number
    initialOffset: number
    range: number
    bodyColor: string
}

const VEHICLES: readonly VehicleSpec[] = [
    // Foreground Eastbound vehicle timed to glide past during Shot 02 (Street Arrival)
    {
        axis: 'x',
        laneCoord: 5.25,
        direction: 1,
        speed: 4.2,
        initialOffset: -13.5,
        range: 34,
        bodyColor: '#1B3947',
    },
    // Second Eastbound vehicle further along avenue
    {
        axis: 'x',
        laneCoord: 5.25,
        direction: 1,
        speed: 3.8,
        initialOffset: 11.0,
        range: 34,
        bodyColor: '#254856',
    },
    // Westbound vehicles on inner avenue lane
    {
        axis: 'x',
        laneCoord: 3.95,
        direction: -1,
        speed: 4.0,
        initialOffset: 8.5,
        range: 34,
        bodyColor: '#152E3A',
    },
    {
        axis: 'x',
        laneCoord: 3.95,
        direction: -1,
        speed: 3.6,
        initialOffset: -18.0,
        range: 34,
        bodyColor: '#294957',
    },
    // Cross street vehicles adding depth on left and right roads
    {
        axis: 'z',
        laneCoord: -8.9,
        direction: 1,
        speed: 3.1,
        initialOffset: -14.0,
        range: 26,
        bodyColor: '#1E3C49',
    },
    {
        axis: 'z',
        laneCoord: 9.3,
        direction: -1,
        speed: 3.3,
        initialOffset: 10.0,
        range: 26,
        bodyColor: '#173440',
    },
]

function createHeadlightGlowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (ctx) {
        const grad = ctx.createRadialGradient(32, 48, 2, 32, 32, 32)
        grad.addColorStop(0, 'rgba(255, 240, 200, 0.72)')
        grad.addColorStop(0.45, 'rgba(255, 214, 145, 0.25)')
        grad.addColorStop(1, 'rgba(255, 200, 120, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 64, 64)
    }
    return new THREE.CanvasTexture(canvas)
}

export function CityTraffic({ reducedMotion = false }: { reducedMotion?: boolean }) {
    const groupRefs = useRef<(THREE.Group | null)[]>([])
    const offsetsRef = useRef<number[]>(VEHICLES.map((v) => v.initialOffset))
    const headlightTexture = useMemo(() => createHeadlightGlowTexture(), [])

    useEffect(() => {
        return () => {
            headlightTexture.dispose()
        }
    }, [headlightTexture])

    useFrame((_, delta) => {
        if (reducedMotion) return
        const dt = Math.min(delta, 0.05)

        VEHICLES.forEach((v, idx) => {
            const group = groupRefs.current[idx]
            if (!group) return

            let next = offsetsRef.current[idx] + v.direction * v.speed * dt
            if (next > v.range) next = -v.range
            if (next < -v.range) next = v.range
            offsetsRef.current[idx] = next

            if (v.axis === 'x') {
                group.position.set(next, -0.02, v.laneCoord)
                group.rotation.y = v.direction > 0 ? Math.PI / 2 : -Math.PI / 2
            } else {
                group.position.set(v.laneCoord, -0.02, next)
                group.rotation.y = v.direction > 0 ? 0 : Math.PI
            }
        })
    })

    return (
        <group name="city-traffic">
            {VEHICLES.map((v, idx) => {
                const startX = v.axis === 'x' ? v.initialOffset : v.laneCoord
                const startZ = v.axis === 'x' ? v.laneCoord : v.initialOffset
                const rotY =
                    v.axis === 'x'
                        ? v.direction > 0
                            ? Math.PI / 2
                            : -Math.PI / 2
                        : v.direction > 0
                          ? 0
                          : Math.PI

                return (
                    <group
                        key={idx}
                        ref={(el) => {
                            groupRefs.current[idx] = el
                        }}
                        position={[startX, -0.02, startZ]}
                        rotation={[0, rotY, 0]}
                    >
                        {/* Lower chassis */}
                        <mesh position={[0, 0.09, 0]} castShadow>
                            <boxGeometry args={[0.28, 0.11, 0.62]} />
                            <meshStandardMaterial
                                color={v.bodyColor}
                                roughness={0.35}
                                metalness={0.65}
                            />
                        </mesh>

                        {/* Cabin glazing */}
                        <mesh position={[0, 0.175, -0.04]}>
                            <boxGeometry args={[0.24, 0.085, 0.34]} />
                            <meshPhysicalMaterial
                                color="#4D8996"
                                roughness={0.12}
                                metalness={0.4}
                                transparent
                                opacity={0.78}
                            />
                        </mesh>

                        {/* Warm Headlights */}
                        <mesh position={[-0.09, 0.095, 0.315]}>
                            <boxGeometry args={[0.055, 0.028, 0.014]} />
                            <meshBasicMaterial color="#FFF1CC" />
                        </mesh>
                        <mesh position={[0.09, 0.095, 0.315]}>
                            <boxGeometry args={[0.055, 0.028, 0.014]} />
                            <meshBasicMaterial color="#FFF1CC" />
                        </mesh>

                        {/* Headlight road projection pool */}
                        <mesh
                            position={[0, 0.005, 0.85]}
                            rotation={[-Math.PI / 2, 0, 0]}
                        >
                            <planeGeometry args={[0.68, 1.15]} />
                            <meshBasicMaterial
                                map={headlightTexture}
                                transparent
                                opacity={0.45}
                                depthWrite={false}
                                blending={THREE.AdditiveBlending}
                            />
                        </mesh>

                        {/* Crimson Taillights */}
                        <mesh position={[-0.09, 0.095, -0.315]}>
                            <boxGeometry args={[0.055, 0.024, 0.014]} />
                            <meshBasicMaterial color="#FF453A" />
                        </mesh>
                        <mesh position={[0.09, 0.095, -0.315]}>
                            <boxGeometry args={[0.055, 0.024, 0.014]} />
                            <meshBasicMaterial color="#FF453A" />
                        </mesh>
                    </group>
                )
            })}
        </group>
    )
}
