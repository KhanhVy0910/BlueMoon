import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LIGHT_PATTERN_COUNT } from './BuildingShared'
import type { IntroVisualState } from './introTypes'

type TowerSpec = {
    x: number
    z: number
    w: number
    h: number
    d: number
    color: string
    hasCrown: boolean
    variant: 0 | 1
}

/**
 * 6 hardcoded natural nocturnal window patterns (14 rows x 12 cols) for background towers.
 * '.' = unlit, 'B' = bright warm, 'W' = warm amber, 'D' = dim dusk, 'C' = soft cool interior.
 */
const BACKGROUND_WINDOW_PATTERNS: readonly (readonly string[])[] = [
    // Pattern 0: Early evening (~42% lit, natural apartment clusters)
    [
        'BB..W....B..',
        '..W..BB...D.',
        'W...D..WW...',
        '.BB..W....C.',
        '...WW..B.D..',
        'D.B...C..WW.',
        '.W..BB..D...',
        'BB...D.W..B.',
        '..C.W...BB..',
        'W..D..BB...W',
        '.BB..W...D..',
        '...WW..C..B.',
        'D.B...W..WW.',
        '.W..D..BB...',
    ],
    // Pattern 1: Prime evening (~62% lit, lively urban skyline)
    [
        'BB.WW.B.C.W.',
        'W.BB..WW.B.D',
        '.WW.BB.D.WW.',
        'B.C.WW.BB..W',
        'WW.B..C.WW.B',
        '.BB.DW.BB.D.',
        'W..BB.WW.C.W',
        'BB.W..B.WW.B',
        '.D.WW.C.BB..',
        'W.BB.D.WW.B.',
        'BB..WW.B..WW',
        '.C.BB.W.DD.B',
        'WW.D.BB.W..W',
        '.BB.W..WW.C.',
    ],
    // Pattern 2: Mid-evening (~36% lit, cozy warm scatter)
    [
        'W...BB...D..',
        '..D...W....B',
        '.BB..C..W...',
        '....W..D..BB',
        'D..B....WW..',
        '.W...BB...C.',
        '...WW..D.B..',
        'B...C...W..D',
        '.DD..BB...W.',
        '...W...WW...',
        'BB..D....B..',
        '..C..W..D..W',
        'W..BB....C..',
        '.D...WW..B..',
    ],
    // Pattern 3: Upper lounges & warm residential mix (~32% lit)
    [
        'BB.W...C..W.',
        'W..BB.D..BB.',
        '.WW..B.W..D.',
        '...D...W....',
        '.W...D....B.',
        '...C...W....',
        'D....B...D..',
        '..W....C....',
        '....D...W...',
        '.B...W....D.',
        'BB..W..D..W.',
        '.W.BB...C.BB',
        'W...D.BB..W.',
        '..BB..W..D..',
    ],
    // Pattern 4: Shifted residential zones (~28% lit)
    [
        '..BB...W....',
        'W....D...BB.',
        '..C...W....D',
        '.D..BB...W..',
        '...W...C...B',
        'BB...D...W..',
        '..W....BB...',
        '....C...D..W',
        '.B...W....D.',
        '...WW..B....',
        'D...C...WW..',
        '.WW...D...B.',
        '....B..W...C',
        '.D...BB..W..',
    ],
    // Pattern 5: Late-night tranquil (~16% lit, calm dark skyline)
    [
        '....W.......',
        '.D.......B..',
        '......C.....',
        '..W........D',
        '.......W....',
        '....B.......',
        '.C.......D..',
        '......W.....',
        '...D........',
        '........B...',
        '.W....C.....',
        '....D......W',
        '..B.........',
        '.......D...W',
    ],
]

function createDaylightFacadeTexture(variant: 0 | 1): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 512
    const ctx = canvas.getContext('2d')

    if (ctx) {
        ctx.fillStyle = variant === 0 ? '#CFDCE5' : '#CBD6CF'
        ctx.fillRect(0, 0, 256, 512)

        const cols = 10
        const rows = 28
        const cellW = 256 / cols
        const cellH = 512 / rows

        for (let r = 1; r < rows - 1; r++) {
            ctx.fillStyle = 'rgba(53, 30, 40, 0.08)'
            ctx.fillRect(0, r * cellH, 256, 2)

            for (let c = 1; c < cols - 1; c++) {
                const shade = (r * 7 + c * 13 + variant * 5) % 4
                if (shade === 0) {
                    ctx.fillStyle = 'rgba(215, 239, 255, 0.85)'
                } else if (shade === 1) {
                    ctx.fillStyle = 'rgba(174, 184, 160, 0.42)'
                } else if (shade === 2) {
                    ctx.fillStyle = 'rgba(130, 162, 184, 0.38)'
                } else {
                    ctx.fillStyle = 'rgba(53, 30, 40, 0.14)'
                }
                ctx.fillRect(c * cellW + 3, r * cellH + 4, cellW - 6, cellH - 7)
            }
        }
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.needsUpdate = true
    return texture
}

function createDistantWindowTexture(
    patternIndex: number,
    colShift: number,
    rowShift: number
): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    const pattern = BACKGROUND_WINDOW_PATTERNS[patternIndex % LIGHT_PATTERN_COUNT]

    if (ctx) {
        ctx.fillStyle = '#26151D'
        ctx.fillRect(0, 0, 256, 512)

        const cols = 12
        const rows = 34
        const cellW = 256 / cols
        const cellH = 512 / rows

        for (let r = 2; r < rows - 2; r++) {
            const patternRow = pattern[(r + rowShift) % pattern.length]
            for (let c = 1; c < cols - 1; c++) {
                const code = patternRow[(c + colShift) % patternRow.length]
                if (code === '.') continue

                if (code === 'B') {
                    ctx.fillStyle = 'rgba(233, 240, 86, 0.84)'
                } else if (code === 'W') {
                    ctx.fillStyle = 'rgba(255, 92, 52, 0.72)'
                } else if (code === 'D') {
                    ctx.fillStyle = 'rgba(174, 184, 160, 0.45)'
                } else {
                    ctx.fillStyle = 'rgba(215, 239, 255, 0.52)'
                }

                ctx.fillRect(
                    c * cellW + 4,
                    r * cellH + 4,
                    cellW - 8,
                    cellH - 7
                )
            }
        }
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.ClampToEdgeWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    return texture
}

const CURATED_TOWERS: readonly TowerSpec[] = [
    // Left skyline cluster (well clear of Block A, open night-sky gaps)
    { x: -23.5, z: -17.5, w: 3.1, h: 11.2, d: 2.8, color: '#0B1426', hasCrown: true, variant: 0 },
    { x: -18.0, z: -21.0, w: 2.8, h: 13.4, d: 2.6, color: '#0B1426', hasCrown: true, variant: 1 },
    { x: -14.2, z: -15.0, w: 2.4, h: 8.2, d: 2.2, color: '#0B1426', hasCrown: false, variant: 0 },
    { x: -15.5, z: 3.2, w: 2.4, h: 5.2, d: 2.3, color: '#0B1426', hasCrown: false, variant: 1 },
    { x: -16.8, z: -4.2, w: 2.2, h: 6.4, d: 2.1, color: '#0B1426', hasCrown: false, variant: 0 },

    // Distant center-back horizon (pushed deep into fog so Blocks A-D stand out cleanly)
    { x: -9.8, z: -24.0, w: 2.8, h: 10.6, d: 2.5, color: '#0B1426', hasCrown: true, variant: 1 },
    { x: -4.2, z: -28.5, w: 2.6, h: 12.8, d: 2.4, color: '#0B1426', hasCrown: true, variant: 0 },
    { x: 2.0, z: -26.5, w: 2.9, h: 11.5, d: 2.6, color: '#0B1426', hasCrown: true, variant: 1 },
    { x: 8.2, z: -23.5, w: 2.5, h: 9.4, d: 2.3, color: '#0B1426', hasCrown: false, variant: 0 },

    // Right skyline cluster (framing right side without blocking camera corridor)
    { x: 14.5, z: -14.5, w: 2.4, h: 7.8, d: 2.2, color: '#0B1426', hasCrown: false, variant: 1 },
    { x: 18.8, z: -19.5, w: 3.0, h: 12.4, d: 2.7, color: '#0B1426', hasCrown: true, variant: 0 },
    { x: 24.5, z: -16.5, w: 2.7, h: 9.8, d: 2.5, color: '#0B1426', hasCrown: true, variant: 1 },
    { x: 15.8, z: -4.5, w: 2.2, h: 5.4, d: 2.1, color: '#0B1426', hasCrown: false, variant: 0 },
]

export function BackgroundCity({
    lightPattern,
    interactive = true,
    introStateRef,
    onCycleLights,
    lightsOn = false,
}: {
    lightPattern: number
    interactive?: boolean
    introStateRef?: RefObject<IntroVisualState>
    onCycleLights?: () => void
    lightsOn?: boolean
}) {
    const groupARef = useRef<THREE.InstancedMesh>(null)
    const groupBRef = useRef<THREE.InstancedMesh>(null)
    const crownRef = useRef<THREE.InstancedMesh>(null)
    const beaconRef = useRef<THREE.InstancedMesh>(null)
    const matARef = useRef<THREE.MeshStandardMaterial>(null)
    const matBRef = useRef<THREE.MeshStandardMaterial>(null)
    const lastFactorRef = useRef<number>(-1)

    useFrame(() => {
        if (!introStateRef) return
        const factor = introStateRef.current.backgroundFactor
        if (Math.abs(factor - lastFactorRef.current) < 0.002) return
        lastFactorRef.current = factor
        const baseIntensity = lightsOn ? 0.02 : 0.32
        if (matARef.current) matARef.current.emissiveIntensity = baseIntensity * factor
        if (matBRef.current) matBRef.current.emissiveIntensity = baseIntensity * factor
    })

    const { texturesA, texturesB, dayTextureA, dayTextureB } = useMemo(() => {
        return {
            texturesA: Array.from({ length: LIGHT_PATTERN_COUNT }, (_, idx) =>
                createDistantWindowTexture(idx, 0, 0)
            ),
            texturesB: Array.from({ length: LIGHT_PATTERN_COUNT }, (_, idx) =>
                createDistantWindowTexture(idx, 5, 6)
            ),
            dayTextureA: createDaylightFacadeTexture(0),
            dayTextureB: createDaylightFacadeTexture(1),
        }
    }, [])

    useEffect(() => {
        return () => {
            texturesA.forEach((tex) => tex.dispose())
            texturesB.forEach((tex) => tex.dispose())
            dayTextureA.dispose()
            dayTextureB.dispose()
        }
    }, [texturesA, texturesB, dayTextureA, dayTextureB])

    useEffect(() => {
        const idx = lightPattern % LIGHT_PATTERN_COUNT
        if (matARef.current) {
            matARef.current.emissiveMap = texturesA[idx]
            matARef.current.needsUpdate = true
        }
        if (matBRef.current) {
            matBRef.current.emissiveMap = texturesB[idx]
            matBRef.current.needsUpdate = true
        }
    }, [lightPattern, texturesA, texturesB])

    const { towersA, towersB, crownedTowers } = useMemo(() => {
        return {
            towersA: CURATED_TOWERS.filter((t) => t.variant === 0),
            towersB: CURATED_TOWERS.filter((t) => t.variant === 1),
            crownedTowers: CURATED_TOWERS.filter((t) => t.hasCrown),
        }
    }, [])

    useLayoutEffect(() => {
        const dummy = new THREE.Object3D()
        const color = new THREE.Color()

        const populateGroup = (
            mesh: THREE.InstancedMesh | null,
            list: TowerSpec[]
        ) => {
            if (!mesh) return
            list.forEach((t, i) => {
                dummy.position.set(t.x, t.h / 2 - 0.05, t.z)
                dummy.rotation.set(0, 0, 0)
                dummy.scale.set(t.w, t.h, t.d)
                dummy.updateMatrix()
                mesh.setMatrixAt(i, dummy.matrix)
                color.set(lightsOn ? '#FFFFFF' : t.color)
                mesh.setColorAt(i, color)
            })
            mesh.instanceMatrix.needsUpdate = true
            if (mesh.instanceColor) {
                mesh.instanceColor.needsUpdate = true
            }
        }

        populateGroup(groupARef.current, towersA)
        populateGroup(groupBRef.current, towersB)

        crownedTowers.forEach((t, i) => {
            if (crownRef.current) {
                dummy.position.set(t.x, t.h + 0.3, t.z)
                dummy.rotation.set(0, 0, 0)
                dummy.scale.set(t.w * 0.56, 0.7, t.d * 0.56)
                dummy.updateMatrix()
                crownRef.current.setMatrixAt(i, dummy.matrix)
            }
            if (beaconRef.current) {
                dummy.position.set(t.x, t.h + 0.76, t.z)
                dummy.rotation.set(0, 0, 0)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                beaconRef.current.setMatrixAt(i, dummy.matrix)
            }
        })

        if (crownRef.current) {
            crownRef.current.instanceMatrix.needsUpdate = true
        }
        if (beaconRef.current) {
            beaconRef.current.instanceMatrix.needsUpdate = true
        }
    }, [towersA, towersB, crownedTowers, lightsOn])

    const activeIdx = lightPattern % LIGHT_PATTERN_COUNT

    return (
        <group
            name="background-city"
            onClick={
                interactive && onCycleLights
                    ? (event) => {
                          event.stopPropagation()
                          if (event.delta > 5) return
                          onCycleLights()
                      }
                    : undefined
            }
        >
            {/* Background Tower Group A */}
            <instancedMesh ref={groupARef} args={[undefined, undefined, towersA.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    ref={matARef}
                    color={lightsOn ? '#E3EEF5' : '#FFFFFF'}
                    map={lightsOn ? dayTextureA : null}
                    roughness={0.78}
                    metalness={0.18}
                    emissive="#FFFFFF"
                    emissiveMap={texturesA[activeIdx]}
                    emissiveIntensity={
                        (lightsOn ? 0.0 : 0.32) *
                        (introStateRef ? introStateRef.current.backgroundFactor : 1)
                    }
                />
            </instancedMesh>

            {/* Background Tower Group B (shifted window distribution for variety) */}
            <instancedMesh ref={groupBRef} args={[undefined, undefined, towersB.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    ref={matBRef}
                    color={lightsOn ? '#DFEAE4' : '#FFFFFF'}
                    map={lightsOn ? dayTextureB : null}
                    roughness={0.78}
                    metalness={0.18}
                    emissive="#FFFFFF"
                    emissiveMap={texturesB[activeIdx]}
                    emissiveIntensity={
                        (lightsOn ? 0.0 : 0.32) *
                        (introStateRef ? introStateRef.current.backgroundFactor : 1)
                    }
                />
            </instancedMesh>

            {/* Stepped mechanical crowns on taller background towers */}
            <instancedMesh ref={crownRef} args={[undefined, undefined, crownedTowers.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={lightsOn ? '#B5C2B8' : '#26151D'} roughness={0.75} metalness={0.2} />
            </instancedMesh>

            {/* Subtle rooftop beacon lights */}
            <instancedMesh ref={beaconRef} args={[undefined, undefined, crownedTowers.length]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshBasicMaterial color="#929DB0" />
            </instancedMesh>
        </group>
    )
}
