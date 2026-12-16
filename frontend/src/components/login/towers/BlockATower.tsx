import { useMemo } from 'react'
import type { RefObject } from 'react'
import {
    InstancedBoxes,
    LobbyPodium,
    TowerWrapper,
    getFixedWindowGlowColor,
} from '../BuildingShared'
import type { BoxInstance, BuildingProps } from '../BuildingShared'
import type { IntroVisualState } from '../introTypes'

export function BlockATower(props: BuildingProps) {
    const { position, width, height, depth, color, name, selected, lightPattern, interactive = true, ambientLife = true, introStateRef, onSelect } = props
    const podiumH = 0.72
    const shaftStart = podiumH + 0.06
    const floors = 8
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
                <BlockAContent
                    width={width}
                    height={height}
                    depth={depth}
                    color={color}
                    podiumH={podiumH}
                    shaftStart={shaftStart}
                    floors={floors}
                    floorH={floorH}
                    frontCols={4}
                    sideCols={3}
                    lightPattern={lightPattern}
                    ambientLife={ambientLife}
                    introStateRef={introStateRef}
                    highlighted={highlighted}
                />
            )}
        </TowerWrapper>
    )
}

function BlockAContent({
    width,
    height,
    depth,
    color,
    podiumH,
    shaftStart,
    floors,
    floorH,
    frontCols,
    sideCols,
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
    frontCols: number
    sideCols: number
    lightPattern: number
    ambientLife: boolean
    introStateRef?: RefObject<IntroVisualState>
    highlighted: boolean
}) {
    const geometryData = useMemo(() => {
        const slabs: BoxInstance[] = []
        const fins: BoxInstance[] = []
        const mullions: BoxInstance[] = []
        const windowGlows: BoxInstance[] = []
        const glassPanes: BoxInstance[] = []
        const balconySlabs: BoxInstance[] = []
        const balconyGlass: BoxInstance[] = []
        const handrails: BoxInstance[] = []

        const coreW = width - 0.14
        const coreD = depth - 0.14

        // Corner & bay vertical structural columns / fins
        for (let c = 0; c <= frontCols; c++) {
            const x = -width / 2 + (c * width) / frontCols
            const isCorner = c === 0 || c === frontCols
            const finW = isCorner ? 0.12 : 0.065
            const shaftH = height - shaftStart
            const centerY = shaftStart + shaftH / 2
            fins.push(
                { position: [x, centerY, depth / 2 - 0.01], scale: [finW, shaftH, 0.11] },
                { position: [x, centerY, -depth / 2 + 0.01], scale: [finW, shaftH, 0.11] }
            )
        }

        for (let c = 1; c < sideCols; c++) {
            const z = -depth / 2 + (c * depth) / sideCols
            const shaftH = height - shaftStart
            const centerY = shaftStart + shaftH / 2
            fins.push(
                { position: [width / 2 - 0.01, centerY, z], scale: [0.1, shaftH, 0.06] },
                { position: [-width / 2 + 0.01, centerY, z], scale: [0.1, shaftH, 0.06] }
            )
        }

        const bayW = width / frontCols
        const sideBayD = depth / sideCols

        for (let f = 0; f < floors; f++) {
            const floorBaseY = shaftStart + f * floorH
            const winY = floorBaseY + floorH * 0.5
            const winH = floorH * 0.72

            // Horizontal architectural slab band wrapping tower
            slabs.push({
                position: [0, floorBaseY + floorH - 0.02, 0],
                scale: [width + 0.06, 0.048, depth + 0.06],
            })

            // Front & Back bays
            for (let c = 0; c < frontCols; c++) {
                const bx = -width / 2 + (c + 0.5) * bayW
                const paneW = bayW * 0.78

                for (const dir of [1, -1] as const) {
                    const zFace = dir * (coreD / 2 + 0.01)
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 0 : 3,
                        highlighted
                    )

                    windowGlows.push({
                        position: [bx, winY, zFace],
                        scale: [paneW * 0.9, winH * 0.9, 0.02],
                        color: glowColor,
                        revealOrder: (f / floors) * 0.56 + ((c % 4) / 4) * 0.18,
                    })

                    glassPanes.push({
                        position: [bx, winY, dir * (coreD / 2 + 0.032)],
                        scale: [paneW, winH, 0.018],
                    })

                    // Window head/sill aluminum mullion frame
                    mullions.push(
                        {
                            position: [bx, winY + winH / 2 + 0.015, dir * (coreD / 2 + 0.036)],
                            scale: [paneW + 0.04, 0.025, 0.03],
                        },
                        {
                            position: [bx, winY, dir * (coreD / 2 + 0.036)],
                            scale: [0.022, winH, 0.026],
                        }
                    )

                    // Alternating checkerboard balcony bays for modern rhythm
                    const hasBalcony = (f + c) % 2 === 1
                    if (hasBalcony) {
                        const balD = 0.25
                        const balZ = dir * (depth / 2 + balD / 2 - 0.02)
                        const railZ = dir * (depth / 2 + balD - 0.035)
                        balconySlabs.push({
                            position: [bx, floorBaseY + 0.022, balZ],
                            scale: [bayW * 0.86, 0.042, balD],
                        })
                        balconyGlass.push({
                            position: [bx, floorBaseY + 0.14, railZ],
                            scale: [bayW * 0.82, 0.2, 0.018],
                        })
                        handrails.push({
                            position: [bx, floorBaseY + 0.245, railZ],
                            scale: [bayW * 0.84, 0.02, 0.028],
                        })
                    }
                }
            }

            // Left & Right side bays
            for (let c = 0; c < sideCols; c++) {
                const bz = -depth / 2 + (c + 0.5) * sideBayD
                const paneD = sideBayD * 0.74

                for (const dir of [1, -1] as const) {
                    const xFace = dir * (coreW / 2 + 0.01)
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 1 : 4,
                        highlighted
                    )

                    windowGlows.push({
                        position: [xFace, winY, bz],
                        scale: [0.02, winH * 0.9, paneD * 0.9],
                        color: glowColor,
                        revealOrder: (f / floors) * 0.56 + ((c % 3) / 3) * 0.18,
                    })

                    glassPanes.push({
                        position: [dir * (coreW / 2 + 0.032), winY, bz],
                        scale: [0.018, winH, paneD],
                    })

                    mullions.push({
                        position: [dir * (coreW / 2 + 0.036), winY, bz],
                        scale: [0.026, winH, 0.022],
                    })

                    // Center side bay gets balcony on every even floor
                    if (c === 1 && f % 2 === 0) {
                        const balW = 0.22
                        const balX = dir * (width / 2 + balW / 2 - 0.02)
                        const railX = dir * (width / 2 + balW - 0.035)
                        balconySlabs.push({
                            position: [balX, floorBaseY + 0.022, bz],
                            scale: [balW, 0.042, sideBayD * 0.82],
                        })
                        balconyGlass.push({
                            position: [railX, floorBaseY + 0.14, bz],
                            scale: [0.018, 0.2, sideBayD * 0.78],
                        })
                        handrails.push({
                            position: [railX, floorBaseY + 0.245, bz],
                            scale: [0.028, 0.02, sideBayD * 0.8],
                        })
                    }
                }
            }
        }

        // Rooftop louver blades
        const roofBaseY = height + 0.06
        for (let i = -2; i <= 2; i++) {
            mullions.push({
                position: [i * 0.18, roofBaseY + 0.2, depth * 0.29],
                scale: [0.04, 0.26, 0.03],
            })
        }

        return {
            coreW,
            coreD,
            slabs,
            fins,
            mullions,
            windowGlows,
            glassPanes,
            balconySlabs,
            balconyGlass,
            handrails,
        }
    }, [width, height, depth, shaftStart, floors, floorH, frontCols, sideCols, lightPattern, highlighted])

    return (
        <>
            <LobbyPodium
                width={width}
                depth={depth}
                podiumHeight={podiumH}
                stoneColor="#3F5D4D"
                canopyColor="#3F3758"
                accentColor="#3F3758"
                highlighted={highlighted}
                introStateRef={introStateRef}
            />

            {/* Recessed Structural Core */}
            <mesh
                position={[0, shaftStart + (height - shaftStart) / 2, 0]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[geometryData.coreW, height - shaftStart, geometryData.coreD]} />
                <meshStandardMaterial
                    color={highlighted ? '#3F3758' : color}
                    roughness={0.5}
                    metalness={0.25}
                    emissive="#3F3758"
                    emissiveIntensity={highlighted ? 0.55 : 0.12}
                />
            </mesh>

            {/* Horizontal Slab Bands */}
            <InstancedBoxes
                items={geometryData.slabs}
                color={highlighted ? '#9D96B3' : '#554C6E'}
                roughness={0.55}
                metalness={0.25}
                castShadow
                receiveShadow
            />

            {/* Vertical Architectural Fins */}
            <InstancedBoxes
                items={geometryData.fins}
                color={highlighted ? '#554C6E' : '#3F3758'}
                roughness={0.42}
                metalness={0.45}
                emissive="#3F3758"
                emissiveIntensity={highlighted ? 0.4 : 0.08}
                castShadow
            />

            {/* Mullions & Rooftop Louvers */}
            <InstancedBoxes
                items={geometryData.mullions}
                color="#2B2A3A"
                roughness={0.32}
                metalness={0.75}
            />

            {/* Varied Warm Interior Room Illumination */}
            <InstancedBoxes
                items={geometryData.windowGlows}
                useInstanceColor
                unlit
                ambientLife={ambientLife}
                introStateRef={introStateRef}
                forceLit={highlighted}
            />

            {/* Reflective Tinted Architectural Glass */}
            <InstancedBoxes
                items={geometryData.glassPanes}
                color="#554C6E"
                glass
                opacity={0.44}
                roughness={0.1}
                metalness={0.35}
            />

            {/* Projecting Balconies & Railings */}
            <InstancedBoxes
                items={geometryData.balconySlabs}
                color="#3F5D4D"
                roughness={0.52}
                metalness={0.25}
                castShadow
                receiveShadow
            />
            <InstancedBoxes
                items={geometryData.balconyGlass}
                color="#9D96B3"
                glass
                opacity={0.42}
                roughness={0.08}
                metalness={0.3}
            />
            <InstancedBoxes
                items={geometryData.handrails}
                color="#2B2A3A"
                roughness={0.3}
                metalness={0.8}
            />

            {/* Rooftop Parapet & Mechanical Penthouse */}
            <mesh position={[0, height + 0.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[width + 0.12, 0.1, depth + 0.12]} />
                <meshStandardMaterial color="#3F3758" roughness={0.45} metalness={0.35} />
            </mesh>
            <mesh position={[0, height + 0.09, 0]}>
                <boxGeometry args={[width + 0.14, 0.018, depth + 0.14]} />
                <meshBasicMaterial color="#3F3758" />
            </mesh>
            <mesh position={[0, height + 0.28, 0]} castShadow>
                <boxGeometry args={[width * 0.56, 0.36, depth * 0.58]} />
                <meshStandardMaterial color="#3F3758" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[0, height + 0.52, 0]}>
                <sphereGeometry args={[0.06, 12, 12]} />
                <meshBasicMaterial color="#3F3758" />
            </mesh>
        </>
    )
}
