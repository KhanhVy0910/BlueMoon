import { useMemo } from 'react'
import type { RefObject } from 'react'
import {
    InstancedBoxes,
    InstancedFoliage,
    LobbyPodium,
    TowerWrapper,
    getFixedWindowGlowColor,
} from '../BuildingShared'
import type { BoxInstance, BuildingProps } from '../BuildingShared'
import type { IntroVisualState } from '../introTypes'

export function BlockCTower(props: BuildingProps) {
    const { position, width, height, depth, color, name, selected, lightPattern, interactive = true, ambientLife = true, introStateRef, onSelect } = props
    const podiumH = 0.74
    const shaftStart = podiumH + 0.06
    const floors = 9
    const floorH = (height - shaftStart) / floors

    return (
        <TowerWrapper
            position={position}
            name={name}
            selected={selected}
            interactive={interactive}
            onSelect={onSelect}
        >
            {({ highlighted }) => (
                <BlockCContent
                    width={width}
                    height={height}
                    depth={depth}
                    color={color}
                    podiumH={podiumH}
                    shaftStart={shaftStart}
                    floors={floors}
                    floorH={floorH}
                    lightPattern={lightPattern}
                    ambientLife={ambientLife}
                    introStateRef={introStateRef}
                    highlighted={highlighted}
                />
            )}
        </TowerWrapper>
    )
}

function BlockCContent({
    width,
    height,
    depth,
    color,
    podiumH,
    shaftStart,
    floors,
    floorH,
    lightPattern,
    ambientLife,
    introStateRef,
    highlighted,
}: {
    width: number
    height: number
    depth: number
    color: string
    podiumH: number
    shaftStart: number
    floors: number
    floorH: number
    lightPattern: number
    ambientLife: boolean
    introStateRef?: RefObject<IntroVisualState>
    highlighted: boolean
}) {
    const geometryData = useMemo(() => {
        const slabs: BoxInstance[] = []
        const piers: BoxInstance[] = []
        const mullions: BoxInstance[] = []
        const windowGlows: BoxInstance[] = []
        const glassPanes: BoxInstance[] = []
        const balconySlabs: BoxInstance[] = []
        const balconySoffits: BoxInstance[] = []
        const balconyGlass: BoxInstance[] = []
        const handrails: BoxInstance[] = []
        const planterBoxes: BoxInstance[] = []
        const foliage: BoxInstance[] = []

        const coreW = width - 0.14
        const coreD = depth - 0.14
        const frontCols = 4
        const sideCols = 3
        const bayW = width / frontCols
        const sideBayD = depth / sideCols
        const shaftH = height - shaftStart
        const shaftMidY = shaftStart + shaftH / 2

        // Corner & central vertical structural piers framing wide family balconies
        for (const px of [-width / 2, 0, width / 2]) {
            const isCenter = px === 0
            piers.push(
                {
                    position: [px, shaftMidY, depth / 2 - 0.01],
                    scale: [isCenter ? 0.11 : 0.13, shaftH, 0.12],
                },
                {
                    position: [px, shaftMidY, -depth / 2 + 0.01],
                    scale: [isCenter ? 0.11 : 0.13, shaftH, 0.12],
                }
            )
        }

        for (let f = 0; f < floors; f++) {
            const floorBaseY = shaftStart + f * floorH
            const winY = floorBaseY + floorH * 0.5
            const winH = floorH * 0.72

            // Wide horizontal concrete floor plate bands
            slabs.push({
                position: [0, floorBaseY + floorH - 0.02, 0],
                scale: [width + 0.08, 0.052, depth + 0.08],
            })

            // Front & Back recessed wide residential windows
            for (let c = 0; c < frontCols; c++) {
                const bx = -width / 2 + (c + 0.5) * bayW
                const paneW = bayW * 0.82

                for (const dir of [1, -1] as const) {
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 2 : 5,
                        highlighted
                    )

                    windowGlows.push({
                        position: [bx, winY, dir * (coreD / 2 + 0.01)],
                        scale: [paneW * 0.9, winH * 0.9, 0.02],
                        color: glowColor,
                        revealOrder: 0.1 + (f / floors) * 0.52 + ((c % 4) / 4) * 0.16,
                    })
                    glassPanes.push({
                        position: [bx, winY, dir * (coreD / 2 + 0.032)],
                        scale: [paneW, winH, 0.018],
                    })
                    mullions.push({
                        position: [bx, winY, dir * (coreD / 2 + 0.036)],
                        scale: [0.022, winH, 0.024],
                    })
                }
            }

            // Two wide sweeping family balconies per floor on Front & Back (spanning pairs of bays)
            for (const dir of [1, -1] as const) {
                for (const side of [-1, 1] as const) {
                    const balCenterX = side * (width * 0.25)
                    const balW = width * 0.43
                    const balD = 0.31
                    const balZ = dir * (depth / 2 + balD / 2 - 0.02)
                    const railZ = dir * (depth / 2 + balD - 0.032)

                    balconySlabs.push({
                        position: [balCenterX, floorBaseY + 0.025, balZ],
                        scale: [balW, 0.044, balD],
                    })
                    // Warm wood-toned architectural soffit under-panel
                    balconySoffits.push({
                        position: [balCenterX, floorBaseY - 0.002, balZ],
                        scale: [balW * 0.94, 0.014, balD * 0.86],
                    })
                    balconyGlass.push({
                        position: [balCenterX, floorBaseY + 0.145, railZ],
                        scale: [balW * 0.96, 0.2, 0.018],
                    })
                    handrails.push({
                        position: [balCenterX, floorBaseY + 0.25, railZ],
                        scale: [balW * 0.98, 0.02, 0.028],
                    })

                    // Integrated greenery planters on staggered front & back balconies
                    const hasGreenery = (f + (side > 0 ? 1 : 0)) % 2 === 1
                    if (hasGreenery) {
                        const planterX = balCenterX + side * (balW * 0.26)
                        const planterZ = dir * (depth / 2 + balD - 0.1)
                        planterBoxes.push({
                            position: [planterX, floorBaseY + 0.085, planterZ],
                            scale: [0.24, 0.08, 0.11],
                        })
                        foliage.push(
                            {
                                position: [planterX - 0.05, floorBaseY + 0.165, planterZ],
                                scale: [0.14, 0.14, 0.13],
                            },
                            {
                                position: [planterX + 0.05, floorBaseY + 0.15, planterZ],
                                scale: [0.13, 0.12, 0.12],
                            }
                        )
                    }
                }
            }

            // Left & Right side bays with center wide family balcony
            for (let c = 0; c < sideCols; c++) {
                const bz = -depth / 2 + (c + 0.5) * sideBayD
                for (const dir of [1, -1] as const) {
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 3 : 0,
                        highlighted
                    )

                    windowGlows.push({
                        position: [dir * (coreW / 2 + 0.01), winY, bz],
                        scale: [0.02, winH * 0.9, sideBayD * 0.78],
                        color: glowColor,
                        revealOrder: 0.1 + (f / floors) * 0.52 + ((c % 3) / 3) * 0.16,
                    })
                    glassPanes.push({
                        position: [dir * (coreW / 2 + 0.032), winY, bz],
                        scale: [0.018, winH, sideBayD * 0.84],
                    })
                }
            }

            // Continuous side balconies spanning middle 2/3 on every floor
            for (const dir of [1, -1] as const) {
                const balW = 0.22
                const balD = depth * 0.58
                const balX = dir * (width / 2 + balW / 2 - 0.02)
                const railX = dir * (width / 2 + balW - 0.032)

                balconySlabs.push({
                    position: [balX, floorBaseY + 0.025, 0],
                    scale: [balW, 0.044, balD],
                })
                balconyGlass.push({
                    position: [railX, floorBaseY + 0.145, 0],
                    scale: [0.018, 0.2, balD * 0.94],
                })
                handrails.push({
                    position: [railX, floorBaseY + 0.25, 0],
                    scale: [0.028, 0.02, balD * 0.96],
                })
            }
        }

        // Rooftop pergola trellis beams & terrace greenery
        for (let i = -3; i <= 3; i++) {
            mullions.push({
                position: [i * 0.24, height + 0.42, 0.12],
                scale: [0.04, 0.045, depth * 0.68],
            })
        }
        foliage.push(
            { position: [-width * 0.34, height + 0.17, depth * 0.32], scale: [0.18, 0.16, 0.18] },
            { position: [width * 0.34, height + 0.17, depth * 0.32], scale: [0.18, 0.16, 0.18] }
        )

        return {
            coreW,
            coreD,
            slabs,
            piers,
            mullions,
            windowGlows,
            glassPanes,
            balconySlabs,
            balconySoffits,
            balconyGlass,
            handrails,
            planterBoxes,
            foliage,
        }
    }, [width, height, depth, shaftStart, floors, floorH, lightPattern, highlighted])

    return (
        <>
            {/* Welcoming Family Lobby Podium with Warm Wood-Tone Canopy */}
            <LobbyPodium
                width={width}
                depth={depth}
                podiumHeight={podiumH}
                stoneColor="#3F5D4D"
                canopyColor="#929DB0"
                accentColor="#1B335C"
                highlighted={highlighted}
                canopyDepth={0.38}
                introStateRef={introStateRef}
            />

            {/* Main Core */}
            <mesh
                position={[0, shaftStart + (height - shaftStart) / 2, 0]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[geometryData.coreW, height - shaftStart, geometryData.coreD]} />
                <meshStandardMaterial
                    color={highlighted ? '#1B335C' : color}
                    roughness={0.48}
                    metalness={0.25}
                    emissive="#1B335C"
                    emissiveIntensity={highlighted ? 0.55 : 0.14}
                />
            </mesh>

            {/* Horizontal Warm Concrete Slabs */}
            <InstancedBoxes
                items={geometryData.slabs}
                color={highlighted ? '#2D5C9E' : '#3F5D4D'}
                roughness={0.55}
                metalness={0.22}
                castShadow
                receiveShadow
            />

            {/* Structural Piers */}
            <InstancedBoxes
                items={geometryData.piers}
                color={highlighted ? '#234A7C' : '#1B335C'}
                roughness={0.46}
                metalness={0.35}
                castShadow
            />

            {/* Mullions & Rooftop Pergola */}
            <InstancedBoxes
                items={geometryData.mullions}
                color="#0B1426"
                roughness={0.35}
                metalness={0.72}
            />

            {/* Warm Welcoming Interior Illumination */}
            <InstancedBoxes
                items={geometryData.windowGlows}
                useInstanceColor
                unlit
                ambientLife={ambientLife}
                introStateRef={introStateRef}
                forceLit={highlighted}
            />

            {/* Tinted Architectural Glass */}
            <InstancedBoxes
                items={geometryData.glassPanes}
                color="#2D5C9E"
                glass
                opacity={0.42}
                roughness={0.1}
                metalness={0.32}
            />

            {/* Wide Family Balconies + Warm Wood Soffits */}
            <InstancedBoxes
                items={geometryData.balconySlabs}
                color="#3F5D4D"
                roughness={0.52}
                metalness={0.22}
                castShadow
                receiveShadow
            />
            <InstancedBoxes
                items={geometryData.balconySoffits}
                color="#1B335C"
                roughness={0.62}
                metalness={0.1}
            />
            <InstancedBoxes
                items={geometryData.balconyGlass}
                color="#2D5C9E"
                glass
                opacity={0.4}
                roughness={0.08}
                metalness={0.3}
            />
            <InstancedBoxes
                items={geometryData.handrails}
                color="#1B335C"
                roughness={0.32}
                metalness={0.75}
            />

            {/* Biophilic Balcony Planters & Foliage */}
            <InstancedBoxes
                items={geometryData.planterBoxes}
                color="#1B335C"
                roughness={0.65}
            />
            <InstancedFoliage items={geometryData.foliage} color="#1B335C" />

            {/* Landscaped Rooftop Terrace & Pergola Frame */}
            <mesh position={[0, height + 0.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[width + 0.14, 0.1, depth + 0.14]} />
                <meshStandardMaterial color="#1B335C" roughness={0.48} metalness={0.3} />
            </mesh>
            <mesh position={[0, height + 0.095, 0]}>
                <boxGeometry args={[width + 0.16, 0.016, depth + 0.16]} />
                <meshBasicMaterial color="#1B335C" />
            </mesh>
            <mesh position={[0, height + 0.25, -0.15]} castShadow>
                <boxGeometry args={[width * 0.52, 0.32, depth * 0.45]} />
                <meshStandardMaterial color="#1B335C" roughness={0.5} metalness={0.35} />
            </mesh>
            <mesh position={[0, height + 0.48, -0.15]}>
                <sphereGeometry args={[0.06, 12, 12]} />
                <meshBasicMaterial color="#1B335C" />
            </mesh>
        </>
    )
}
