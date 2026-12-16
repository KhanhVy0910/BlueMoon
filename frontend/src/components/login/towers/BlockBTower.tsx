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

export function BlockBTower(props: BuildingProps) {
    const { position, width, height, depth, color, name, selected, lightPattern, interactive = true, ambientLife = true, introStateRef, onSelect } = props
    const podiumH = 0.88
    const shaftStart = podiumH + 0.06
    const floors = 11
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
                <BlockBContent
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

function BlockBContent({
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
        const metallicFins: BoxInstance[] = []
        const mullions: BoxInstance[] = []
        const windowGlows: BoxInstance[] = []
        const glassPanes: BoxInstance[] = []
        const balconySlabs: BoxInstance[] = []
        const balconyGlass: BoxInstance[] = []
        const handrails: BoxInstance[] = []
        const accentStrips: BoxInstance[] = []
        const skyFoliage: BoxInstance[] = []

        const coreW = width - 0.16
        const coreD = depth - 0.16
        const frontCols = 5
        const sideCols = 3
        const bayW = width / frontCols
        const sideBayD = depth / sideCols
        const shaftH = height - shaftStart
        const shaftMidY = shaftStart + shaftH / 2

        // Full-height signature vertical metallic fins framing the central curtain-wall spine & corners
        const spineEdgeX = bayW * 0.85
        for (const fx of [-width / 2, -spineEdgeX, spineEdgeX, width / 2]) {
            const isSpine = Math.abs(Math.abs(fx) - spineEdgeX) < 0.05
            metallicFins.push(
                {
                    position: [fx, shaftMidY, depth / 2 + (isSpine ? 0.05 : 0.0)],
                    scale: [isSpine ? 0.075 : 0.12, shaftH + 0.18, isSpine ? 0.14 : 0.12],
                },
                {
                    position: [fx, shaftMidY, -depth / 2 - (isSpine ? 0.05 : 0.0)],
                    scale: [isSpine ? 0.075 : 0.12, shaftH + 0.18, isSpine ? 0.14 : 0.12],
                }
            )
        }

        // Subtle vertical orange architectural accent ribs on the spine fins
        for (const fx of [-spineEdgeX, spineEdgeX]) {
            accentStrips.push({
                position: [fx, shaftMidY, depth / 2 + 0.122],
                scale: [0.016, shaftH * 0.92, 0.012],
            })
        }

        const skyTerraceFloor = 6

        for (let f = 0; f < floors; f++) {
            const floorBaseY = shaftStart + f * floorH
            const winY = floorBaseY + floorH * 0.5
            const winH = floorH * 0.78
            const isSkyTerrace = f === skyTerraceFloor

            // Projecting floor slab edges
            slabs.push({
                position: [0, floorBaseY + floorH - 0.02, 0],
                scale: [width + 0.08, 0.048, depth + 0.08],
            })

            // Front & Back 5 bays (center 3 form glass curtain-wall spine; outer 2 form winged balconies)
            for (let c = 0; c < frontCols; c++) {
                const bx = -width / 2 + (c + 0.5) * bayW
                const isCenterSpine = c >= 1 && c <= 3

                for (const dir of [1, -1] as const) {
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 1 : 4,
                        highlighted
                    )

                    if (isCenterSpine) {
                        // Curtain-wall full-bleed glass spine projecting slightly proud of core
                        const zGlass = dir * (depth / 2 + 0.01)
                        windowGlows.push({
                            position: [bx, winY, zGlass - dir * 0.03],
                            scale: [bayW * 0.92, winH * 0.92, 0.02],
                            color: glowColor,
                            revealOrder: 0.05 + (f / floors) * 0.56 + ((c % 4) / 4) * 0.16,
                        })
                        glassPanes.push({
                            position: [bx, winY, zGlass],
                            scale: [bayW * 0.96, winH, 0.022],
                        })
                        // Curtain wall transoms & mullions
                        mullions.push(
                            {
                                position: [bx, floorBaseY + floorH - 0.06, zGlass + dir * 0.012],
                                scale: [bayW * 0.98, 0.032, 0.025],
                            },
                            {
                                position: [bx + bayW * 0.48, winY, zGlass + dir * 0.012],
                                scale: [0.022, winH, 0.025],
                            }
                        )
                    } else {
                        // Outer sculptural wings with recessed glass & projecting corner balconies
                        const zCore = dir * (coreD / 2 + 0.01)
                        windowGlows.push({
                            position: [bx, winY, zCore],
                            scale: [bayW * 0.78, winH * 0.88, 0.02],
                            color: glowColor,
                            revealOrder: 0.05 + (f / floors) * 0.56 + ((c % 4) / 4) * 0.16,
                        })
                        glassPanes.push({
                            position: [bx, winY, dir * (coreD / 2 + 0.03)],
                            scale: [bayW * 0.84, winH, 0.018],
                        })

                        if (!isSkyTerrace) {
                            const balD = 0.28
                            const balZ = dir * (depth / 2 + balD / 2 - 0.02)
                            const railZ = dir * (depth / 2 + balD - 0.03)
                            balconySlabs.push({
                                position: [bx, floorBaseY + 0.022, balZ],
                                scale: [bayW * 0.96, 0.044, balD],
                            })
                            balconyGlass.push({
                                position: [bx, floorBaseY + 0.145, railZ],
                                scale: [bayW * 0.92, 0.21, 0.018],
                            })
                            handrails.push({
                                position: [bx, floorBaseY + 0.255, railZ],
                                scale: [bayW * 0.94, 0.02, 0.028],
                            })

                            // Upper penthouse soffit accent strips
                            if (f >= 8 && dir > 0) {
                                accentStrips.push({
                                    position: [bx, floorBaseY + 0.002, balZ + 0.06],
                                    scale: [bayW * 0.7, 0.012, 0.016],
                                })
                            }
                        } else if (dir > 0) {
                            // Sky-terrace feature lighting & greenery on floor 7
                            accentStrips.push({
                                position: [bx, floorBaseY + floorH - 0.05, depth / 2 + 0.02],
                                scale: [bayW * 0.82, 0.022, 0.02],
                            })
                            skyFoliage.push(
                                {
                                    position: [bx - 0.09, floorBaseY + 0.14, depth / 2 + 0.06],
                                    scale: [0.16, 0.18, 0.16],
                                },
                                {
                                    position: [bx + 0.09, floorBaseY + 0.12, depth / 2 + 0.06],
                                    scale: [0.14, 0.15, 0.14],
                                }
                            )
                        }
                    }
                }
            }

            // Left & Right side bays with vertical mullion rhythm & wrap corner balconies
            for (let c = 0; c < sideCols; c++) {
                const bz = -depth / 2 + (c + 0.5) * sideBayD
                for (const dir of [1, -1] as const) {
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 2 : 5,
                        highlighted
                    )

                    windowGlows.push({
                        position: [dir * (coreW / 2 + 0.01), winY, bz],
                        scale: [0.02, winH * 0.88, sideBayD * 0.78],
                        color: glowColor,
                        revealOrder: 0.05 + (f / floors) * 0.56 + ((c % 3) / 3) * 0.16,
                    })
                    glassPanes.push({
                        position: [dir * (coreW / 2 + 0.03), winY, bz],
                        scale: [0.018, winH, sideBayD * 0.84],
                    })
                    mullions.push({
                        position: [dir * (coreW / 2 + 0.036), winY, bz],
                        scale: [0.025, winH, 0.024],
                    })

                    // Side corner wrap balcony on outer side bays (c === 0 or c === 2)
                    if (c !== 1 && !isSkyTerrace) {
                        const balW = 0.2
                        const balX = dir * (width / 2 + balW / 2 - 0.02)
                        const railX = dir * (width / 2 + balW - 0.03)
                        balconySlabs.push({
                            position: [balX, floorBaseY + 0.022, bz],
                            scale: [balW, 0.044, sideBayD * 0.92],
                        })
                        balconyGlass.push({
                            position: [railX, floorBaseY + 0.145, bz],
                            scale: [0.018, 0.21, sideBayD * 0.88],
                        })
                        handrails.push({
                            position: [railX, floorBaseY + 0.255, bz],
                            scale: [0.028, 0.02, sideBayD * 0.9],
                        })
                    }
                }
            }
        }

        return {
            coreW,
            coreD,
            slabs,
            metallicFins,
            mullions,
            windowGlows,
            glassPanes,
            balconySlabs,
            balconyGlass,
            handrails,
            accentStrips,
            skyFoliage,
        }
    }, [width, height, depth, shaftStart, floors, floorH, lightPattern, highlighted])

    return (
        <>
            {/* Grand Signature Podium */}
            <LobbyPodium
                width={width + 0.12}
                depth={depth + 0.1}
                podiumHeight={podiumH}
                stoneColor="#3F5D4D"
                canopyColor="#1B335C"
                accentColor="#1B335C"
                highlighted={highlighted}
                canopyDepth={0.44}
                canopyWidthRatio={0.68}
                introStateRef={introStateRef}
            />

            {/* Main Tower Core */}
            <mesh
                position={[0, shaftStart + (height - shaftStart) / 2, 0]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[geometryData.coreW, height - shaftStart, geometryData.coreD]} />
                <meshStandardMaterial
                    color={highlighted ? '#1B335C' : color}
                    roughness={0.42}
                    metalness={0.32}
                    emissive="#1B335C"
                    emissiveIntensity={highlighted ? 0.55 : 0.14}
                />
            </mesh>

            {/* Horizontal Slab Bands */}
            <InstancedBoxes
                items={geometryData.slabs}
                color={highlighted ? '#2D5C9E' : '#2D5C9E'}
                roughness={0.45}
                metalness={0.35}
                castShadow
                receiveShadow
            />

            {/* Vertical Architectural Metallic Fins */}
            <InstancedBoxes
                items={geometryData.metallicFins}
                color={highlighted ? '#4C8FD9' : '#2D5C9E'}
                roughness={0.32}
                metalness={0.62}
                castShadow
            />

            {/* Curtain Wall Mullions */}
            <InstancedBoxes
                items={geometryData.mullions}
                color="#0B1426"
                roughness={0.28}
                metalness={0.8}
            />

            {/* Warm Varied Apartment & Sky-Lounge Illumination */}
            <InstancedBoxes
                items={geometryData.windowGlows}
                useInstanceColor
                unlit
                ambientLife={ambientLife}
                introStateRef={introStateRef}
                forceLit={highlighted}
            />

            {/* Blue-Green Reflective Curtain Glass */}
            <InstancedBoxes
                items={geometryData.glassPanes}
                color="#2D5C9E"
                glass
                opacity={0.48}
                roughness={0.08}
                metalness={0.4}
            />

            {/* Corner Balconies & Glass Balustrades */}
            <InstancedBoxes
                items={geometryData.balconySlabs}
                color="#3F5D4D"
                roughness={0.48}
                metalness={0.3}
                castShadow
                receiveShadow
            />
            <InstancedBoxes
                items={geometryData.balconyGlass}
                color="#2D5C9E"
                glass
                opacity={0.44}
                roughness={0.08}
                metalness={0.35}
            />
            <InstancedBoxes
                items={geometryData.handrails}
                color="#0B1426"
                roughness={0.28}
                metalness={0.82}
            />

            {/* Sky Terrace Greenery */}
            <InstancedFoliage items={geometryData.skyFoliage} color="#1B335C" />

            {/* Restrained Warm Orange Architectural Accent Strips */}
            <InstancedBoxes items={geometryData.accentStrips} color="#1B335C" unlit />

            {/* Signature Stepped Rooftop Crown */}
            <group position={[0, height, 0]}>
                {/* Lower Crown Parapet Deck */}
                <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
                    <boxGeometry args={[width + 0.2, 0.12, depth + 0.2]} />
                    <meshStandardMaterial color="#1B335C" roughness={0.4} metalness={0.45} />
                </mesh>

                {/* Glazed Rooftop Sky-Lounge Pavilion */}
                <mesh position={[0, 0.34, 0]}>
                    <boxGeometry args={[width * 0.66, 0.44, depth * 0.66]} />
                    <meshBasicMaterial color="#1B335C" transparent opacity={0.62} />
                </mesh>
                <mesh position={[0, 0.34, 0]}>
                    <boxGeometry args={[width * 0.7, 0.46, depth * 0.7]} />
                    <meshPhysicalMaterial
                        color="#2D5C9E"
                        transparent
                        opacity={0.45}
                        roughness={0.1}
                        metalness={0.4}
                    />
                </mesh>

                {/* Cantilevered Floating Crown Halo Blades */}
                <mesh position={[0, 0.6, 0]} castShadow>
                    <boxGeometry args={[width * 1.04, 0.08, depth * 0.92]} />
                    <meshStandardMaterial color="#1B335C" roughness={0.35} metalness={0.55} />
                </mesh>
                <mesh position={[0, 0.56, depth * 0.46 + 0.01]}>
                    <boxGeometry args={[width * 0.96, 0.02, 0.02]} />
                    <meshBasicMaterial color="#1B335C" />
                </mesh>

                {/* Signature Vertical Orange Spire Accent */}
                <mesh position={[0, 0.42, depth / 2 + 0.08]}>
                    <boxGeometry args={[0.045, 0.76, 0.045]} />
                    <meshBasicMaterial color="#1B335C" />
                </mesh>

                {/* Mechanical Core & Beacon */}
                <mesh position={[0, 0.74, -0.08]} castShadow>
                    <boxGeometry args={[width * 0.36, 0.22, depth * 0.36]} />
                    <meshStandardMaterial color="#0B1426" metalness={0.5} />
                </mesh>
                <mesh position={[0, 0.92, -0.08]}>
                    <sphereGeometry args={[0.07, 14, 14]} />
                    <meshBasicMaterial color="#1B335C" />
                </mesh>
            </group>
        </>
    )
}
