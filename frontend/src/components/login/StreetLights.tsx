import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { IntroVisualState } from './introTypes'

type LampSpec = {
    x: number
    y: number
    z: number
    rotationY: number
}

function createLightPoolTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
        const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
        gradient.addColorStop(0, 'rgba(255, 206, 138, 0.72)')
        gradient.addColorStop(0.35, 'rgba(255, 174, 96, 0.34)')
        gradient.addColorStop(0.7, 'rgba(244, 132, 66, 0.1)')
        gradient.addColorStop(1, 'rgba(244, 107, 53, 0)')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, 128, 128)
    }
    const texture = new THREE.CanvasTexture(canvas)
    return texture
}

export function StreetLights({
    introStateRef,
}: {
    introStateRef?: RefObject<IntroVisualState>
}) {
    const baseRef = useRef<THREE.InstancedMesh>(null)
    const poleRef = useRef<THREE.InstancedMesh>(null)
    const armRef = useRef<THREE.InstancedMesh>(null)
    const headRef = useRef<THREE.InstancedMesh>(null)
    const lensRef = useRef<THREE.InstancedMesh>(null)
    const poolRef = useRef<THREE.InstancedMesh>(null)
    const lensMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const poolMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const lightLeftRef = useRef<THREE.PointLight>(null)
    const lightRightRef = useRef<THREE.PointLight>(null)
    const lastFactorRef = useRef<number>(-1)

    useFrame(() => {
        if (!introStateRef) return
        const factor = introStateRef.current.streetFactor
        if (Math.abs(factor - lastFactorRef.current) < 0.002) return
        lastFactorRef.current = factor
        if (lensMatRef.current) lensMatRef.current.opacity = factor
        if (poolMatRef.current) poolMatRef.current.opacity = 0.46 * factor
        if (lightLeftRef.current) lightLeftRef.current.intensity = 4.5 * factor
        if (lightRightRef.current) lightRightRef.current.intensity = 4.5 * factor
    })

    const lightPoolTexture = useMemo(() => createLightPoolTexture(), [])

    useEffect(() => {
        return () => {
            lightPoolTexture.dispose()
        }
    }, [lightPoolTexture])

    const lamps = useMemo<LampSpec[]>(() => {
        const list: LampSpec[] = []

        // Inner front sidewalk (z = 3.12, arm extends along +Z into the avenue)
        const innerXs = [-14.5, -10.5, -6.2, -3.0, 3.3, 6.6, 10.6, 14.5]
        for (const x of innerXs) {
            list.push({ x, y: 0.02, z: 3.12, rotationY: 0 })
        }

        // Outer front sidewalk (z = 6.08, arm extends along -Z into the avenue)
        const outerXs = [-12.5, -6.8, -1.6, 3.6, 9.8, 13.8]
        for (const x of outerXs) {
            list.push({ x, y: 0.02, z: 6.08, rotationY: Math.PI })
        }

        // Left cross street (x = -7.22, arm extends along -X into street)
        for (const z of [1.2, -2.5, -7.2]) {
            list.push({ x: -7.22, y: 0.02, z, rotationY: -Math.PI / 2 })
        }

        // Right cross street (x = 7.62, arm extends along +X into street)
        for (const z of [1.2, -2.5, -7.2]) {
            list.push({ x: 7.62, y: 0.02, z, rotationY: Math.PI / 2 })
        }

        return list
    }, [])

    useLayoutEffect(() => {
        const dummy = new THREE.Object3D()

        lamps.forEach((lamp, i) => {
            const cos = Math.cos(lamp.rotationY)
            const sin = Math.sin(lamp.rotationY)

            // Helper for local-to-world offset around Y rotation
            const worldPos = (lx: number, ly: number, lz: number): [number, number, number] => [
                lamp.x + lx * cos + lz * sin,
                lamp.y + ly,
                lamp.z - lx * sin + lz * cos,
            ]

            // Base plinth
            if (baseRef.current) {
                dummy.position.set(...worldPos(0, 0.06, 0))
                dummy.rotation.set(0, lamp.rotationY, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                baseRef.current.setMatrixAt(i, dummy.matrix)
            }

            // Pole
            if (poleRef.current) {
                dummy.position.set(...worldPos(0, 0.78, 0))
                dummy.rotation.set(0, lamp.rotationY, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                poleRef.current.setMatrixAt(i, dummy.matrix)
            }

            // Cantilevered arm extending in local +Z
            if (armRef.current) {
                dummy.position.set(...worldPos(0, 1.44, 0.22))
                dummy.rotation.set(0, lamp.rotationY, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                armRef.current.setMatrixAt(i, dummy.matrix)
            }

            // Luminaire housing
            if (headRef.current) {
                dummy.position.set(...worldPos(0, 1.43, 0.44))
                dummy.rotation.set(0, lamp.rotationY, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                headRef.current.setMatrixAt(i, dummy.matrix)
            }

            // Warm emissive LED lens
            if (lensRef.current) {
                dummy.position.set(...worldPos(0, 1.408, 0.44))
                dummy.rotation.set(0, lamp.rotationY, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                lensRef.current.setMatrixAt(i, dummy.matrix)
            }

            // Soft warm ground light pool on asphalt/sidewalk
            if (poolRef.current) {
                const [px, , pz] = worldPos(0, 0, 0.52)
                dummy.position.set(px, -0.022, pz)
                dummy.rotation.set(-Math.PI / 2, 0, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                poolRef.current.setMatrixAt(i, dummy.matrix)
            }
        })

        ;[baseRef, poleRef, armRef, headRef, lensRef, poolRef].forEach((ref) => {
            if (ref.current) {
                ref.current.instanceMatrix.needsUpdate = true
            }
        })
    }, [lamps])

    return (
        <group name="street-lights">
            {/* Base plinths */}
            <instancedMesh ref={baseRef} args={[undefined, undefined, lamps.length]} castShadow>
                <cylinderGeometry args={[0.045, 0.06, 0.12, 10]} />
                <meshStandardMaterial color="#182D38" metalness={0.65} roughness={0.35} />
            </instancedMesh>

            {/* Tapered poles */}
            <instancedMesh ref={poleRef} args={[undefined, undefined, lamps.length]} castShadow>
                <cylinderGeometry args={[0.02, 0.032, 1.38, 10]} />
                <meshStandardMaterial color="#1D3642" metalness={0.7} roughness={0.3} />
            </instancedMesh>

            {/* Cantilevered arms */}
            <instancedMesh ref={armRef} args={[undefined, undefined, lamps.length]}>
                <boxGeometry args={[0.032, 0.028, 0.44]} />
                <meshStandardMaterial color="#23414F" metalness={0.7} roughness={0.3} />
            </instancedMesh>

            {/* Luminaire heads */}
            <instancedMesh ref={headRef} args={[undefined, undefined, lamps.length]}>
                <boxGeometry args={[0.11, 0.036, 0.22]} />
                <meshStandardMaterial color="#1A333F" metalness={0.75} roughness={0.28} />
            </instancedMesh>

            {/* Emissive LED lenses */}
            <instancedMesh ref={lensRef} args={[undefined, undefined, lamps.length]}>
                <boxGeometry args={[0.08, 0.012, 0.17]} />
                <meshBasicMaterial
                    ref={lensMatRef}
                    color="#FFD58E"
                    transparent
                    opacity={introStateRef ? introStateRef.current.streetFactor : 1}
                />
            </instancedMesh>

            {/* Warm light pools on road/sidewalks */}
            <instancedMesh ref={poolRef} args={[undefined, undefined, lamps.length]}>
                <planeGeometry args={[2.1, 2.1]} />
                <meshBasicMaterial
                    ref={poolMatRef}
                    map={lightPoolTexture}
                    transparent
                    opacity={introStateRef ? 0.46 * introStateRef.current.streetFactor : 0.46}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </instancedMesh>

            {/* Two performance-conscious real-time warm lights illuminating the foreground boulevard */}
            <pointLight
                ref={lightLeftRef}
                position={[-3.2, 1.5, 4.1]}
                color="#FFB668"
                intensity={introStateRef ? 4.5 * introStateRef.current.streetFactor : 4.5}
                distance={10}
                decay={2}
            />
            <pointLight
                ref={lightRightRef}
                position={[4.0, 1.5, 4.1]}
                color="#FFB668"
                intensity={introStateRef ? 4.5 * introStateRef.current.streetFactor : 4.5}
                distance={10}
                decay={2}
            />
        </group>
    )
}
