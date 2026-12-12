import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function seeded(seed: number): number {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
    return x - Math.floor(x)
}

export function AtmosphericParticles({
    count = 85,
    reducedMotion = false,
}: {
    count?: number
    reducedMotion?: boolean
}) {
    const pointsRef = useRef<THREE.Points>(null)

    const { geometry, baseData } = useMemo(() => {
        const positions = new Float32Array(count * 3)
        const base: { x: number; y: number; z: number; speed: number; phase: number }[] = []

        for (let i = 0; i < count; i++) {
            const x = (seeded(i * 3 + 1) - 0.5) * 24
            const y = 0.4 + seeded(i * 3 + 2) * 8.5
            const z = (seeded(i * 3 + 3) - 0.5) * 18
            positions[i * 3] = x
            positions[i * 3 + 1] = y
            positions[i * 3 + 2] = z

            base.push({
                x,
                y,
                z,
                speed: 0.25 + seeded(i * 5 + 7) * 0.45,
                phase: seeded(i * 7 + 11) * Math.PI * 2,
            })
        }

        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        return { geometry: geo, baseData: base }
    }, [count])

    useEffect(() => {
        return () => {
            geometry.dispose()
        }
    }, [geometry])

    useFrame((state) => {
        if (reducedMotion) return
        const t = state.clock.elapsedTime
        const attr = geometry.attributes.position as THREE.BufferAttribute
        const arr = attr.array as Float32Array

        for (let i = 0; i < baseData.length; i++) {
            const p = baseData[i]
            arr[i * 3] = p.x + Math.sin(t * p.speed + p.phase) * 0.28
            arr[i * 3 + 1] = p.y + Math.cos(t * p.speed * 0.8 + p.phase) * 0.18
            arr[i * 3 + 2] = p.z + Math.sin(t * p.speed * 0.6 + p.phase) * 0.22
        }
        attr.needsUpdate = true
    })

    return (
        <points ref={pointsRef} geometry={geometry} name="atmospheric-particles">
            <pointsMaterial
                color="#FFD9A0"
                size={0.075}
                transparent
                opacity={0.32}
                sizeAttenuation
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    )
}
