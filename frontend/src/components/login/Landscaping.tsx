import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createPatchySnowTexture } from './RoadSystem'

type TreeSpec = {
    x: number
    y: number
    z: number
    scale: number
    rotY: number
}

type BushSpec = {
    x: number
    y: number
    z: number
    sx: number
    sy: number
    sz: number
}

type PlanterSpec = {
    x: number
    y: number
    z: number
    w: number
    d: number
}

export function Landscaping({
    reducedMotion = false,
    snowEnabled = true,
}: {
    reducedMotion?: boolean
    snowEnabled?: boolean
}) {
    const trunkRef = useRef<THREE.InstancedMesh>(null)
    const canopyLowerRef = useRef<THREE.InstancedMesh>(null)
    const canopyUpperRef = useRef<THREE.InstancedMesh>(null)
    const canopyUpperSnowRef = useRef<THREE.InstancedMesh>(null)
    const cypressTrunkRef = useRef<THREE.InstancedMesh>(null)
    const cypressConeRef = useRef<THREE.InstancedMesh>(null)
    const cypressSnowRef = useRef<THREE.InstancedMesh>(null)
    const bushRef = useRef<THREE.InstancedMesh>(null)
    const bushSnowRef = useRef<THREE.InstancedMesh>(null)
    const swayDummy = useMemo(() => new THREE.Object3D(), [])
    const planterBoxRef = useRef<THREE.InstancedMesh>(null)
    const planterGlowRef = useRef<THREE.InstancedMesh>(null)
    const bollardPostRef = useRef<THREE.InstancedMesh>(null)
    const bollardHeadRef = useRef<THREE.InstancedMesh>(null)
    const lawnSnowTexture = useMemo(
        () => (snowEnabled ? createPatchySnowTexture(0.95) : null),
        [snowEnabled]
    )

    useEffect(() => {
        return () => {
            lawnSnowTexture?.dispose()
        }
    }, [lawnSnowTexture])

    const trees = useMemo<TreeSpec[]>(
        () => [
            // Complex side & rear courtyard trees
            { x: -6.05, y: 0.0, z: 0.9, scale: 1.0, rotY: 0.3 },
            { x: -6.05, y: 0.0, z: -1.7, scale: 1.15, rotY: 1.1 },
            { x: 6.4, y: 0.0, z: 0.7, scale: 1.05, rotY: 2.2 },
            { x: 6.4, y: 0.0, z: -1.9, scale: 1.1, rotY: 0.8 },
            { x: -4.2, y: 0.0, z: -2.65, scale: 1.12, rotY: 1.7 },
            { x: -1.1, y: 0.0, z: -2.75, scale: 1.2, rotY: 2.8 },
            { x: 2.1, y: 0.0, z: -2.65, scale: 1.08, rotY: 0.5 },
            { x: 4.9, y: 0.0, z: -2.75, scale: 1.05, rotY: 1.4 },

            // Courtyard gap accent trees (between Block A/B and Block C/D)
            { x: -2.6, y: 0.0, z: 1.62, scale: 0.85, rotY: 0.9 },
            { x: 3.5, y: 0.0, z: 1.55, scale: 0.88, rotY: 2.1 },

            // Outer front sidewalk avenue trees (keeping x: [0.5, 5.5] open for camera sightline)
            { x: -13.0, y: 0.02, z: 6.5, scale: 1.1, rotY: 0.4 },
            { x: -10.2, y: 0.02, z: 6.5, scale: 1.0, rotY: 1.9 },
            { x: -6.2, y: 0.02, z: 6.5, scale: 1.05, rotY: 2.7 },
            { x: -3.0, y: 0.02, z: 6.5, scale: 0.95, rotY: 0.8 },
            { x: -0.35, y: 0.02, z: 6.5, scale: 0.92, rotY: 1.5 },
            { x: 6.3, y: 0.02, z: 6.5, scale: 1.05, rotY: 2.3 },
            { x: 10.2, y: 0.02, z: 6.5, scale: 1.12, rotY: 0.6 },
            { x: 13.5, y: 0.02, z: 6.5, scale: 1.0, rotY: 1.2 },
        ],
        []
    )

    // Slender architectural cypresses flanking the entrance & central court
    const cypresses = useMemo<TreeSpec[]>(
        () => [
            { x: -2.35, y: 0.0, z: 2.15, scale: 0.95, rotY: 0 },
            { x: 3.15, y: 0.0, z: 2.15, scale: 0.95, rotY: 0.7 },
            { x: -0.95, y: 0.0, z: 1.35, scale: 0.82, rotY: 1.2 },
            { x: 1.75, y: 0.0, z: 1.35, scale: 0.82, rotY: 2.0 },
        ],
        []
    )

    // Raised modern planters along sidewalks & plaza edges
    const planters = useMemo<PlanterSpec[]>(
        () => [
            // Inner front plaza edge left & right of entrance
            { x: -5.4, y: 0.01, z: 2.42, w: 1.15, d: 0.42 },
            { x: -3.9, y: 0.01, z: 2.42, w: 1.15, d: 0.42 },
            { x: -2.65, y: 0.01, z: 2.42, w: 0.85, d: 0.42 },
            { x: 3.85, y: 0.01, z: 2.42, w: 1.0, d: 0.42 },
            { x: 5.25, y: 0.01, z: 2.42, w: 1.15, d: 0.42 },
            { x: 6.45, y: 0.01, z: 2.42, w: 0.85, d: 0.42 },
            // Low-profile outer boulevard planters in the camera corridor
            { x: 1.55, y: 0.02, z: 6.5, w: 1.3, d: 0.45 },
            { x: 4.15, y: 0.02, z: 6.5, w: 1.3, d: 0.45 },
        ],
        []
    )

    // Bushes & trimmed hedges inside planters and along building borders
    const bushes = useMemo<BushSpec[]>(() => {
        const list: BushSpec[] = []

        // Greenery inside each planter
        planters.forEach((p) => {
            const count = p.w > 1.05 ? 3 : 2
            for (let k = 0; k < count; k++) {
                const offset = (k - (count - 1) / 2) * (p.w / count) * 0.82
                list.push({
                    x: p.x + offset,
                    y: p.y + 0.14,
                    z: p.z,
                    sx: 0.28,
                    sy: 0.16,
                    sz: 0.24,
                })
            }
        })

        // Side & front courtyard hedge accents
        const hedgeSpots: [number, number, number][] = [
            [-5.95, 0.0, -0.35],
            [-5.95, 0.0, 0.15],
            [-5.95, 0.0, -2.4],
            [6.35, 0.0, -0.55],
            [6.35, 0.0, -1.1],
            [6.35, 0.0, -2.5],
            [-4.6, 0.0, 1.55],
            [-3.4, 0.0, 1.55],
            [1.6, 0.0, 1.55],
            [2.6, 0.0, 1.55],
            [0.35, 0.0, 1.75], // Central drop-off island shrubs
            [0.15, 0.0, 1.75],
            [0.55, 0.0, 1.75],
        ]
        hedgeSpots.forEach(([x, y, z]) => {
            list.push({ x, y: y + 0.09, z, sx: 0.34, sy: 0.18, sz: 0.3 })
        })

        return list
    }, [planters])

    // Architectural landscape bollard lights along complex perimeter & walkways
    const bollards = useMemo<[number, number, number][]>(
        () => [
            [-5.8, 0.0, 2.08],
            [-4.4, 0.0, 2.08],
            [-3.0, 0.0, 2.08],
            [-1.7, 0.0, 2.08],
            [2.4, 0.0, 2.08],
            [3.8, 0.0, 2.08],
            [5.2, 0.0, 2.08],
            [6.4, 0.0, 2.08],
            [-6.45, 0.0, 0.8],
            [-6.45, 0.0, -1.5],
            [6.85, 0.0, 0.8],
            [6.85, 0.0, -1.5],
        ],
        []
    )

    useLayoutEffect(() => {
        const dummy = new THREE.Object3D()

        trees.forEach((t, i) => {
            if (trunkRef.current) {
                dummy.position.set(t.x, t.y + 0.32 * t.scale, t.z)
                dummy.rotation.set(0, t.rotY, 0)
                dummy.scale.set(t.scale, t.scale, t.scale)
                dummy.updateMatrix()
                trunkRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (canopyLowerRef.current) {
                dummy.position.set(t.x, t.y + 0.78 * t.scale, t.z)
                dummy.rotation.set(0, t.rotY, 0)
                dummy.scale.set(t.scale, t.scale * 0.85, t.scale)
                dummy.updateMatrix()
                canopyLowerRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (canopyUpperRef.current) {
                dummy.position.set(t.x + 0.04 * t.scale, t.y + 1.06 * t.scale, t.z - 0.03 * t.scale)
                dummy.rotation.set(0, t.rotY + 0.6, 0)
                dummy.scale.set(t.scale * 0.72, t.scale * 0.68, t.scale * 0.72)
                dummy.updateMatrix()
                canopyUpperRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (canopyUpperSnowRef.current) {
                dummy.position.set(t.x + 0.04 * t.scale, t.y + 1.15 * t.scale, t.z - 0.03 * t.scale)
                dummy.rotation.set(0, t.rotY + 0.6, 0)
                dummy.scale.set(t.scale * 0.58, t.scale * 0.34, t.scale * 0.58)
                dummy.updateMatrix()
                canopyUpperSnowRef.current.setMatrixAt(i, dummy.matrix)
            }
        })

        cypresses.forEach((c, i) => {
            if (cypressTrunkRef.current) {
                dummy.position.set(c.x, c.y + 0.18 * c.scale, c.z)
                dummy.rotation.set(0, c.rotY, 0)
                dummy.scale.set(c.scale, c.scale, c.scale)
                dummy.updateMatrix()
                cypressTrunkRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (cypressConeRef.current) {
                dummy.position.set(c.x, c.y + 0.78 * c.scale, c.z)
                dummy.rotation.set(0, c.rotY, 0)
                dummy.scale.set(c.scale, c.scale, c.scale)
                dummy.updateMatrix()
                cypressConeRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (cypressSnowRef.current) {
                dummy.position.set(c.x, c.y + 1.07 * c.scale, c.z)
                dummy.rotation.set(0, c.rotY, 0)
                dummy.scale.set(c.scale, c.scale, c.scale)
                dummy.updateMatrix()
                cypressSnowRef.current.setMatrixAt(i, dummy.matrix)
            }
        })

        planters.forEach((p, i) => {
            if (planterBoxRef.current) {
                dummy.position.set(p.x, p.y + 0.06, p.z)
                dummy.rotation.set(0, 0, 0)
                dummy.scale.set(p.w, 0.12, p.d)
                dummy.updateMatrix()
                planterBoxRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (planterGlowRef.current) {
                dummy.position.set(p.x, p.y + 0.014, p.z + p.d / 2 + 0.005)
                dummy.rotation.set(0, 0, 0)
                dummy.scale.set(p.w * 0.9, 0.018, 0.015)
                dummy.updateMatrix()
                planterGlowRef.current.setMatrixAt(i, dummy.matrix)
            }
        })

        bushes.forEach((b, i) => {
            if (bushRef.current) {
                dummy.position.set(b.x, b.y, b.z)
                dummy.rotation.set(0, (i * 0.7) % Math.PI, 0)
                dummy.scale.set(b.sx, b.sy, b.sz)
                dummy.updateMatrix()
                bushRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (bushSnowRef.current) {
                dummy.position.set(b.x, b.y + b.sy * 0.34, b.z)
                dummy.rotation.set(0, (i * 0.7) % Math.PI, 0)
                dummy.scale.set(b.sx * 0.8, b.sy * 0.42, b.sz * 0.8)
                dummy.updateMatrix()
                bushSnowRef.current.setMatrixAt(i, dummy.matrix)
            }
        })

        bollards.forEach(([bx, by, bz], i) => {
            if (bollardPostRef.current) {
                dummy.position.set(bx, by + 0.1, bz)
                dummy.rotation.set(0, 0, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                bollardPostRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (bollardHeadRef.current) {
                dummy.position.set(bx, by + 0.21, bz)
                dummy.rotation.set(0, 0, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                bollardHeadRef.current.setMatrixAt(i, dummy.matrix)
            }
        })

        ;[
            trunkRef,
            canopyLowerRef,
            canopyUpperRef,
            canopyUpperSnowRef,
            cypressTrunkRef,
            cypressConeRef,
            cypressSnowRef,
            bushRef,
            bushSnowRef,
            planterBoxRef,
            planterGlowRef,
            bollardPostRef,
            bollardHeadRef,
        ].forEach((ref) => {
            if (ref.current) {
                ref.current.instanceMatrix.needsUpdate = true
            }
        })
    }, [trees, cypresses, planters, bushes, bollards, snowEnabled])

    useFrame((state) => {
        if (reducedMotion) return
        const t = state.clock.elapsedTime

        if (canopyUpperRef.current) {
            trees.forEach((tree, i) => {
                const swayX = Math.sin(t * 1.15 + tree.x * 0.45) * 0.028
                const swayZ = Math.cos(t * 0.9 + tree.z * 0.45) * 0.022
                swayDummy.position.set(
                    tree.x + 0.04 * tree.scale,
                    tree.y + 1.06 * tree.scale,
                    tree.z - 0.03 * tree.scale
                )
                swayDummy.rotation.set(swayX, tree.rotY + 0.6, swayZ)
                swayDummy.scale.set(tree.scale * 0.72, tree.scale * 0.68, tree.scale * 0.72)
                swayDummy.updateMatrix()
                canopyUpperRef.current!.setMatrixAt(i, swayDummy.matrix)

                if (canopyUpperSnowRef.current) {
                    swayDummy.position.set(
                        tree.x + 0.04 * tree.scale,
                        tree.y + 1.15 * tree.scale,
                        tree.z - 0.03 * tree.scale
                    )
                    swayDummy.scale.set(tree.scale * 0.58, tree.scale * 0.34, tree.scale * 0.58)
                    swayDummy.updateMatrix()
                    canopyUpperSnowRef.current.setMatrixAt(i, swayDummy.matrix)
                }
            })
            canopyUpperRef.current.instanceMatrix.needsUpdate = true
            if (canopyUpperSnowRef.current) {
                canopyUpperSnowRef.current.instanceMatrix.needsUpdate = true
            }
        }

        if (cypressConeRef.current) {
            cypresses.forEach((c, i) => {
                const swayZ = Math.sin(t * 1.3 + c.x * 0.6) * 0.025
                swayDummy.position.set(c.x, c.y + 0.78 * c.scale, c.z)
                swayDummy.rotation.set(0, c.rotY, swayZ)
                swayDummy.scale.set(c.scale, c.scale, c.scale)
                swayDummy.updateMatrix()
                cypressConeRef.current!.setMatrixAt(i, swayDummy.matrix)

                if (cypressSnowRef.current) {
                    swayDummy.position.set(c.x, c.y + 1.07 * c.scale, c.z)
                    swayDummy.updateMatrix()
                    cypressSnowRef.current.setMatrixAt(i, swayDummy.matrix)
                }
            })
            cypressConeRef.current.instanceMatrix.needsUpdate = true
            if (cypressSnowRef.current) {
                cypressSnowRef.current.instanceMatrix.needsUpdate = true
            }
        }
    })

    return (
        <group name="landscaping">
            {/* Green Courtyard Lawn Areas */}
            <mesh position={[-5.95, 0.004, -0.45]} receiveShadow>
                <boxGeometry args={[1.05, 0.012, 4.9]} />
                <meshStandardMaterial color="#0D2F2D" roughness={0.92} />
            </mesh>
            <mesh position={[6.35, 0.004, -0.45]} receiveShadow>
                <boxGeometry args={[1.05, 0.012, 4.9]} />
                <meshStandardMaterial color="#0D2F2D" roughness={0.92} />
            </mesh>
            <mesh position={[0.2, 0.004, -2.6]} receiveShadow>
                <boxGeometry args={[11.4, 0.012, 1.1]} />
                <meshStandardMaterial color="#0D2F2D" roughness={0.92} />
            </mesh>
            <mesh position={[-4.0, 0.004, 1.55]} receiveShadow>
                <boxGeometry args={[2.1, 0.012, 0.55]} />
                <meshStandardMaterial color="#0F3532" roughness={0.92} />
            </mesh>
            <mesh position={[2.1, 0.004, 1.55]} receiveShadow>
                <boxGeometry args={[1.9, 0.012, 0.55]} />
                <meshStandardMaterial color="#0F3532" roughness={0.92} />
            </mesh>

            {/* Light Snow Dusting on Lawns */}
            {snowEnabled && lawnSnowTexture ? (
                <group name="lawn-snow-dusting">
                    {[
                        { pos: [-5.95, 0.011, -0.45] as [number, number, number], size: [1.02, 4.85] as [number, number] },
                        { pos: [6.35, 0.011, -0.45] as [number, number, number], size: [1.02, 4.85] as [number, number] },
                        { pos: [0.2, 0.011, -2.6] as [number, number, number], size: [11.3, 1.06] as [number, number] },
                        { pos: [-4.0, 0.011, 1.55] as [number, number, number], size: [2.05, 0.52] as [number, number] },
                        { pos: [2.1, 0.011, 1.55] as [number, number, number], size: [1.85, 0.52] as [number, number] },
                    ].map((lawn, idx) => (
                        <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={lawn.pos}>
                            <planeGeometry args={lawn.size} />
                            <meshStandardMaterial
                                map={lawnSnowTexture}
                                transparent
                                opacity={0.72}
                                roughness={0.96}
                                depthWrite={false}
                                polygonOffset
                                polygonOffsetFactor={-1}
                            />
                        </mesh>
                    ))}
                </group>
            ) : null}

            {/* Broad-canopy Architectural Trees */}
            <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow>
                <cylinderGeometry args={[0.04, 0.065, 0.65, 7]} />
                <meshStandardMaterial color="#2C2623" roughness={0.9} />
            </instancedMesh>
            <instancedMesh ref={canopyLowerRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
                <dodecahedronGeometry args={[0.38, 1]} />
                <meshStandardMaterial color="#13423D" roughness={0.82} />
            </instancedMesh>
            <instancedMesh ref={canopyUpperRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
                <dodecahedronGeometry args={[0.32, 1]} />
                <meshStandardMaterial color="#1A544C" roughness={0.8} />
            </instancedMesh>
            {snowEnabled ? (
                <instancedMesh ref={canopyUpperSnowRef} args={[undefined, undefined, trees.length]}>
                    <dodecahedronGeometry args={[0.32, 1]} />
                    <meshStandardMaterial
                        color="#EAF4FA"
                        roughness={0.95}
                        transparent
                        opacity={0.44}
                        depthWrite={false}
                    />
                </instancedMesh>
            ) : null}

            {/* Ornamental Entrance Cypresses */}
            <instancedMesh ref={cypressTrunkRef} args={[undefined, undefined, cypresses.length]} castShadow>
                <cylinderGeometry args={[0.03, 0.045, 0.36, 6]} />
                <meshStandardMaterial color="#2C2623" roughness={0.9} />
            </instancedMesh>
            <instancedMesh ref={cypressConeRef} args={[undefined, undefined, cypresses.length]} castShadow>
                <coneGeometry args={[0.2, 1.05, 8]} />
                <meshStandardMaterial color="#164B44" roughness={0.8} />
            </instancedMesh>
            {snowEnabled ? (
                <instancedMesh ref={cypressSnowRef} args={[undefined, undefined, cypresses.length]}>
                    <coneGeometry args={[0.135, 0.5, 8]} />
                    <meshStandardMaterial
                        color="#EAF4FA"
                        roughness={0.95}
                        transparent
                        opacity={0.42}
                        depthWrite={false}
                    />
                </instancedMesh>
            ) : null}

            {/* Raised Concrete Planters + Warm LED Underglow */}
            <instancedMesh ref={planterBoxRef} args={[undefined, undefined, planters.length]} castShadow receiveShadow>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color="#1C3744" roughness={0.62} metalness={0.18} />
            </instancedMesh>
            <instancedMesh ref={planterGlowRef} args={[undefined, undefined, planters.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color="#F46B35" />
            </instancedMesh>

            {/* Trimmed Shrubs & Hedges */}
            <instancedMesh ref={bushRef} args={[undefined, undefined, bushes.length]} castShadow receiveShadow>
                <dodecahedronGeometry args={[0.6, 1]} />
                <meshStandardMaterial color="#174D45" roughness={0.85} />
            </instancedMesh>
            {snowEnabled ? (
                <instancedMesh ref={bushSnowRef} args={[undefined, undefined, bushes.length]}>
                    <dodecahedronGeometry args={[0.6, 1]} />
                    <meshStandardMaterial
                        color="#EAF4FA"
                        roughness={0.95}
                        transparent
                        opacity={0.4}
                        depthWrite={false}
                    />
                </instancedMesh>
            ) : null}

            {/* Landscape Bollard Lights */}
            <instancedMesh ref={bollardPostRef} args={[undefined, undefined, bollards.length]} castShadow>
                <cylinderGeometry args={[0.032, 0.036, 0.2, 8]} />
                <meshStandardMaterial color="#1B323E" metalness={0.7} roughness={0.32} />
            </instancedMesh>
            <instancedMesh ref={bollardHeadRef} args={[undefined, undefined, bollards.length]}>
                <cylinderGeometry args={[0.034, 0.034, 0.045, 8]} />
                <meshBasicMaterial color="#F46B35" />
            </instancedMesh>
        </group>
    )
}
