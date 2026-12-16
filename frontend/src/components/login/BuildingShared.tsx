import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { IntroVisualState } from './introTypes'

export const LIGHT_PATTERN_COUNT = 6

export type BuildingProps = {
    position: [number, number, number]
    width: number
    height: number
    depth: number
    color: string
    name: string
    selected: string | null
    lightPattern: number
    interactive?: boolean
    ambientLife?: boolean
    introStateRef?: RefObject<IntroVisualState>
    onSelect: (name: string) => void
}

export type BoxInstance = {
    position: [number, number, number]
    scale: [number, number, number]
    rotation?: [number, number, number]
    color?: string
    revealOrder?: number
}

/**
 * 6 hardcoded realistic nocturnal apartment lighting patterns (11 floors x 8 columns).
 * '.' = unlit, 'B' = bright warm living room, 'W' = warm amber room, 'D' = soft dusk/bedroom.
 */
const FIXED_WINDOW_PATTERNS: readonly (readonly string[])[] = [
    // Pattern 0: Early evening (~62% lit, natural apartment clusters)
    [
        'BB.WW.B.',
        '.W.BB.DW',
        'WW..B.BB',
        'B.DD.WW.',
        '.BB.W.B.',
        'W.B..DDW',
        'BB.WW..B',
        '.D.BB.W.',
        'W.BB.W.D',
        'B..WW.BB',
        '.WW.B.W.',
    ],
    // Pattern 1: Prime evening (~78% lit, lively warm residences)
    [
        'BBW.BBW.',
        'W.BB.WWB',
        'BB.WWB.W',
        'DW.BB.BB',
        'BB.W.WWB',
        'W.BBW.B.',
        'BBW.BB.W',
        '.WWB.BBW',
        'BB.DW.WW',
        'W.BB.BBW',
        'BBW.WW.B',
    ],
    // Pattern 2: Mid-evening dinner hour (~52% lit, cozy warm distribution)
    [
        'W.BB..W.',
        '.D..WW.B',
        'BB.W..D.',
        '..WW.BB.',
        'W..B.D.W',
        '.BB..WW.',
        'D.W.BB..',
        '.B.DD..W',
        'WW..B.W.',
        '.D.WW.B.',
        'B..W.BB.',
    ],
    // Pattern 3: Upper penthouses & family floors (~45% lit, natural balance)
    [
        'BB.W..D.',
        '.W..B.W.',
        'D..WW..B',
        '.B.D..W.',
        'W..B.D..',
        '.DD.W.B.',
        'B..W..D.',
        '.WW.B.W.',
        'BB.W.BB.',
        'W.BB.WW.',
        'BB.WW.BB',
    ],
    // Pattern 4: Shifting living/bedroom zones (~40% lit)
    [
        '.WW..B.D',
        'B..D.WW.',
        '..BB..W.',
        'W..W.B..',
        '.D..BB.W',
        'B.W...D.',
        '..WW.B..',
        'D.B..W.B',
        '.W..D.WW',
        'B.WW...D',
        '..B.WW..',
    ],
    // Pattern 5: Late-night tranquil (~24% lit, quiet warm pockets)
    [
        '.W....D.',
        '....B...',
        'D..W....',
        '......B.',
        '..W....D',
        '....D...',
        'B....W..',
        '..D.....',
        '.....W.D',
        '.B......',
        '...W...B',
    ],
]

export function getFixedWindowGlowColor(
    patternIndex: number,
    floor: number,
    col: number,
    faceOffset: number,
    highlighted: boolean
): string {
    const pattern = FIXED_WINDOW_PATTERNS[patternIndex % LIGHT_PATTERN_COUNT]
    const row = pattern[floor % pattern.length]
    const code = row[(col + faceOffset) % row.length]

    switch (code) {
        case 'B':
            return highlighted ? '#F2F6A8' : '#E5EA7A'
        case 'W':
            return highlighted ? '#F5A088' : '#E07A5F'
        case 'D':
            return highlighted ? '#EBF7FF' : '#CFE9FA'
        default:
            return highlighted ? '#4A313C' : '#2E1C25'
    }
}

type InstancedBoxesProps = {
    items: BoxInstance[]
    color?: string
    roughness?: number
    metalness?: number
    emissive?: string
    emissiveIntensity?: number
    transparent?: boolean
    opacity?: number
    castShadow?: boolean
    receiveShadow?: boolean
    unlit?: boolean
    glass?: boolean
    useInstanceColor?: boolean
    ambientLife?: boolean
    introStateRef?: RefObject<IntroVisualState>
    forceLit?: boolean
}

type TwinkleSlot = {
    index: number
    kind: 'toggle' | 'flicker'
    period: number
    offset: number
    baseColor: string
    altColor: string
}

function slotHash(n: number): number {
    const x = Math.sin(n * 91.3458 + 17.13) * 43758.5453
    return x - Math.floor(x)
}

const SHARED_UNIT_BOX = new THREE.BoxGeometry(1, 1, 1)
const SHARED_FOLIAGE_GEO = new THREE.DodecahedronGeometry(0.55, 1)
const OFF_WINDOW_COLOR = new THREE.Color('#0B1426')

export function InstancedBoxes({
    items,
    color = '#FFFFFF',
    roughness = 0.5,
    metalness = 0.25,
    emissive = '#0B1426',
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
    castShadow = false,
    receiveShadow = false,
    unlit = false,
    glass = false,
    useInstanceColor = false,
    ambientLife = false,
    introStateRef,
    forceLit = false,
}: InstancedBoxesProps) {
    const ref = useRef<THREE.InstancedMesh>(null)
    const lastAppliedFactorRef = useRef<number>(-1)
    const tempColor = useMemo(() => new THREE.Color(), [])
    const targetColor = useMemo(() => new THREE.Color(), [])

    const twinkleSlots = useMemo<TwinkleSlot[]>(() => {
        if (!useInstanceColor || !ambientLife || items.length === 0) return []
        const slots: TwinkleSlot[] = []
        const stride = Math.max(10, Math.floor(items.length / 8))

        for (let i = 3; i < items.length && slots.length < 8; i += stride) {
            const item = items[i]
            if (!item.color) continue
            const isOff = item.color === '#0E1B2F' || item.color === '#172C4D' || item.color === '#0B1426'
            const h = slotHash(i + item.position[0] * 13 + item.position[1] * 7)
            const kind: 'toggle' | 'flicker' = !isOff && slots.length % 4 === 1 ? 'flicker' : 'toggle'

            slots.push({
                index: i,
                kind,
                period: 8.5 + h * 7.5, // 8.5s - 16s calm cycle
                offset: h * 12.0,
                baseColor: item.color,
                altColor: isOff ? '#8A6A3A' : '#0E1B2F',
            })
        }
        return slots
    }, [items, useInstanceColor, ambientLife])

    const applyWindowRevealColors = useMemo(() => {
        return (mesh: THREE.InstancedMesh, factor: number) => {
            items.forEach((item, index) => {
                if (!item.color) return
                if (factor >= 1) {
                    tempColor.set(item.color)
                } else {
                    const order = item.revealOrder ?? 0
                    const localT = THREE.MathUtils.clamp((factor - order) / 0.24, 0, 1)
                    targetColor.set(item.color)
                    tempColor.copy(OFF_WINDOW_COLOR).lerp(targetColor, localT)
                }
                mesh.setColorAt(index, tempColor)
            })
            if (mesh.instanceColor) {
                mesh.instanceColor.needsUpdate = true
            }
        }
    }, [items, tempColor, targetColor])

    useLayoutEffect(() => {
        const mesh = ref.current
        if (!mesh || items.length === 0) return

        const dummy = new THREE.Object3D()

        items.forEach((item, index) => {
            dummy.position.set(...item.position)
            if (item.rotation) {
                dummy.rotation.set(...item.rotation)
            } else {
                dummy.rotation.set(0, 0, 0)
            }
            dummy.scale.set(...item.scale)
            dummy.updateMatrix()
            mesh.setMatrixAt(index, dummy.matrix)
        })

        mesh.instanceMatrix.needsUpdate = true

        if (useInstanceColor) {
            const factor = forceLit ? 1 : introStateRef ? introStateRef.current.windowFactor : 1
            applyWindowRevealColors(mesh, factor)
            lastAppliedFactorRef.current = factor
        }
    }, [items, useInstanceColor, ambientLife, introStateRef, applyWindowRevealColors, forceLit])

    useFrame((state) => {
        if (!useInstanceColor || !ref.current) return
        const factor = forceLit ? 1 : introStateRef ? introStateRef.current.windowFactor : 1

        if (introStateRef && Math.abs(factor - lastAppliedFactorRef.current) >= 0.002) {
            applyWindowRevealColors(ref.current, factor)
            lastAppliedFactorRef.current = factor
        }

        if (factor >= 0.99 && twinkleSlots.length > 0 && ref.current.instanceColor) {
            const elapsed = state.clock.elapsedTime
            for (let s = 0; s < twinkleSlots.length; s++) {
                const slot = twinkleSlots[s]
                const cycleT = ((elapsed + slot.offset) % slot.period) / slot.period

                if (slot.kind === 'toggle') {
                    // Gently switch state during middle ~35% of cycle with smooth 0.25s edge
                    let blend = 0
                    if (cycleT > 0.35 && cycleT < 0.72) {
                        if (cycleT < 0.38) {
                            blend = (cycleT - 0.35) / 0.03
                        } else if (cycleT > 0.69) {
                            blend = (0.72 - cycleT) / 0.03
                        } else {
                            blend = 1
                        }
                    }
                    tempColor.set(slot.baseColor)
                    targetColor.set(slot.altColor)
                    tempColor.lerp(targetColor, blend)
                } else {
                    // Rare natural warm bulb dip (~0.45s flicker once per 9-16s cycle)
                    let dim = 0
                    if (cycleT > 0.5 && cycleT < 0.55) {
                        const f = (cycleT - 0.5) / 0.05
                        if (f < 0.28) dim = 0.65
                        else if (f < 0.52) dim = 0.15
                        else if (f < 0.78) dim = 0.52
                        else dim = 0.1
                    }
                    tempColor.set(slot.baseColor).lerp(OFF_WINDOW_COLOR, dim)
                }

                ref.current.setColorAt(slot.index, tempColor)
            }
            ref.current.instanceColor.needsUpdate = true
        }
    })

    if (items.length === 0) return null

    const materialColor = useInstanceColor ? '#FFFFFF' : color

    return (
        <instancedMesh
            key={items.length}
            ref={ref}
            args={[SHARED_UNIT_BOX, undefined, items.length]}
            castShadow={castShadow}
            receiveShadow={receiveShadow}
        >
            {unlit ? (
                <meshBasicMaterial
                    color={materialColor}
                    transparent={transparent}
                    opacity={opacity}
                />
            ) : glass ? (
                <meshPhysicalMaterial
                    color={materialColor}
                    transparent
                    opacity={opacity}
                    roughness={roughness}
                    metalness={metalness}
                    reflectivity={0.85}
                />
            ) : (
                <meshStandardMaterial
                    color={materialColor}
                    roughness={roughness}
                    metalness={metalness}
                    emissive={emissive}
                    emissiveIntensity={emissiveIntensity}
                    transparent={transparent}
                    opacity={opacity}
                />
            )}
        </instancedMesh>
    )
}

export function InstancedFoliage({
    items,
    color = '#1B335C',
}: {
    items: BoxInstance[]
    color?: string
}) {
    const ref = useRef<THREE.InstancedMesh>(null)

    useLayoutEffect(() => {
        const mesh = ref.current
        if (!mesh || items.length === 0) return

        const dummy = new THREE.Object3D()
        items.forEach((item, index) => {
            dummy.position.set(...item.position)
            dummy.rotation.set(0, (index * 0.85) % Math.PI, 0)
            dummy.scale.set(...item.scale)
            dummy.updateMatrix()
            mesh.setMatrixAt(index, dummy.matrix)
        })
        mesh.instanceMatrix.needsUpdate = true
    }, [items])

    if (items.length === 0) return null

    return (
        <instancedMesh
            key={items.length}
            ref={ref}
            args={[SHARED_FOLIAGE_GEO, undefined, items.length]}
            castShadow
            receiveShadow
        >
            <meshStandardMaterial color={color} roughness={0.82} />
        </instancedMesh>
    )
}

type TowerWrapperProps = {
    position: [number, number, number]
    name: string
    selected: string | null
    interactive?: boolean
    onSelect: (name: string) => void
    children: (state: { hovered: boolean; active: boolean; highlighted: boolean }) => ReactNode
}

export function TowerWrapper({
    position,
    name,
    selected,
    interactive = true,
    onSelect,
    children,
}: TowerWrapperProps) {
    const [hovered, setHovered] = useState(false)
    const active = interactive && selected === name
    const highlighted = interactive && (hovered || active)

    return (
        <group
            name={name}
            position={position}
            onPointerOver={
                interactive
                    ? (event) => {
                          event.stopPropagation()
                          setHovered(true)
                          document.body.style.cursor = 'pointer'
                      }
                    : undefined
            }
            onPointerOut={
                interactive
                    ? () => {
                          setHovered(false)
                          document.body.style.cursor = 'auto'
                      }
                    : undefined
            }
            onClick={
                interactive
                    ? (event) => {
                          event.stopPropagation()
                          if (event.delta > 5) return
                          onSelect(name)
                      }
                    : undefined
            }
        >
            {children({ hovered: interactive && hovered, active, highlighted })}
        </group>
    )
}

type LobbyPodiumProps = {
    width: number
    depth: number
    podiumHeight: number
    stoneColor: string
    canopyColor: string
    accentColor: string
    highlighted: boolean
    canopyDepth?: number
    canopyWidthRatio?: number
    introStateRef?: RefObject<IntroVisualState>
}

export function LobbyPodium({
    width,
    depth,
    podiumHeight,
    stoneColor,
    canopyColor,
    accentColor,
    highlighted,
    canopyDepth = 0.34,
    canopyWidthRatio = 0.62,
    introStateRef,
}: LobbyPodiumProps) {
    const pw = width + 0.16
    const pd = depth + 0.14
    const cw = width * canopyWidthRatio
    const lobbyCoreMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const portalMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const soffitMatRef = useRef<THREE.MeshBasicMaterial>(null)

    const targetCoreOpacity = highlighted ? 0.78 : 0.56

    useFrame(() => {
        const factor = introStateRef ? introStateRef.current.windowFactor : 1
        const lobbyFactor = THREE.MathUtils.clamp(factor * 1.6, 0, 1)
        if (lobbyCoreMatRef.current) {
            lobbyCoreMatRef.current.opacity = targetCoreOpacity * lobbyFactor
        }
        if (portalMatRef.current) {
            portalMatRef.current.opacity = 0.85 * lobbyFactor
        }
        if (soffitMatRef.current) {
            soffitMatRef.current.opacity = lobbyFactor
        }
    })

    const columnPositions = useMemo(() => {
        const halfW = pw / 2 - 0.08
        const halfD = pd / 2 - 0.06
        return [
            [-halfW, halfD],
            [-cw / 2 - 0.08, halfD],
            [cw / 2 + 0.08, halfD],
            [halfW, halfD],
            [-halfW, -halfD],
            [halfW, -halfD],
        ] as [number, number][]
    }, [pw, pd, cw])

    return (
        <group name="lobby-podium">
            {/* Base Granite Plinth */}
            <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
                <boxGeometry args={[pw + 0.1, 0.1, pd + 0.1]} />
                <meshStandardMaterial color="#0B1426" roughness={0.65} metalness={0.2} />
            </mesh>

            {/* Warm Glowing Interior Lobby Core */}
            <mesh position={[0, podiumHeight * 0.52, 0]}>
                <boxGeometry args={[pw - 0.18, podiumHeight * 0.78, pd - 0.16]} />
                <meshBasicMaterial
                    ref={lobbyCoreMatRef}
                    color={highlighted ? '#1B335C' : '#1B335C'}
                    transparent
                    opacity={introStateRef ? targetCoreOpacity * Math.min(introStateRef.current.windowFactor * 1.6, 1) : targetCoreOpacity}
                />
            </mesh>

            {/* Interior Reception Feature Wall */}
            <mesh position={[0, podiumHeight * 0.45, -0.05]}>
                <boxGeometry args={[cw * 0.72, podiumHeight * 0.62, 0.12]} />
                <meshStandardMaterial
                    color="#929DB0"
                    emissive="#929DB0"
                    emissiveIntensity={0.4}
                    roughness={0.5}
                />
            </mesh>

            {/* Wrap-around Lobby Curtain Glass */}
            <mesh position={[0, podiumHeight * 0.52, 0]}>
                <boxGeometry args={[pw - 0.06, podiumHeight * 0.84, pd - 0.06]} />
                <meshPhysicalMaterial
                    color="#2D5C9E"
                    transparent
                    opacity={0.46}
                    roughness={0.1}
                    metalness={0.35}
                    reflectivity={0.9}
                />
            </mesh>

            {/* Structural Stone Piers */}
            {columnPositions.map(([cx, cz], idx) => (
                <mesh
                    key={idx}
                    position={[cx, podiumHeight * 0.5, cz]}
                    castShadow
                    receiveShadow
                >
                    <boxGeometry args={[0.13, podiumHeight, 0.13]} />
                    <meshStandardMaterial
                        color={stoneColor}
                        roughness={0.55}
                        metalness={0.18}
                    />
                </mesh>
            ))}

            {/* Podium Transfer Slab Cap */}
            <mesh position={[0, podiumHeight + 0.03, 0]} castShadow receiveShadow>
                <boxGeometry args={[pw + 0.08, 0.07, pd + 0.08]} />
                <meshStandardMaterial
                    color={highlighted ? '#234A7C' : '#1B335C'}
                    roughness={0.45}
                    metalness={0.32}
                />
            </mesh>

            {/* Front Entrance Glass Portal Frame */}
            <mesh position={[0, podiumHeight * 0.42, pd / 2 + 0.01]}>
                <boxGeometry args={[cw * 0.55, podiumHeight * 0.72, 0.04]} />
                <meshBasicMaterial
                    ref={portalMatRef}
                    color="#1B335C"
                    transparent
                    opacity={introStateRef ? 0.85 * Math.min(introStateRef.current.windowFactor * 1.6, 1) : 0.85}
                />
            </mesh>

            {/* Cantilevered Entrance Canopy */}
            <group position={[0, podiumHeight * 0.86, pd / 2 + canopyDepth / 2 - 0.02]}>
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[cw, 0.065, canopyDepth]} />
                    <meshStandardMaterial color={canopyColor} roughness={0.38} metalness={0.55} />
                </mesh>
                {/* Warm Under-Canopy Soffit Strip */}
                <mesh position={[0, -0.035, 0.02]}>
                    <boxGeometry args={[cw * 0.84, 0.01, canopyDepth * 0.58]} />
                    <meshBasicMaterial
                        ref={soffitMatRef}
                        color="#1B335C"
                        transparent
                        opacity={introStateRef ? Math.min(introStateRef.current.windowFactor * 1.6, 1) : 1}
                    />
                </mesh>
                {/* Restrained Orange Accent Edge */}
                <mesh position={[0, 0.005, canopyDepth / 2 + 0.005]}>
                    <boxGeometry args={[cw, 0.018, 0.014]} />
                    <meshBasicMaterial color={accentColor} />
                </mesh>
            </group>
        </group>
    )
}
