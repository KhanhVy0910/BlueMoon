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

export function BlockDTower(props: BuildingProps) {
    const { position, width, height, depth, color, name, selected, lightPattern, interactive = true, ambientLife = true, introStateRef, onSelect } = props
    const podiumH = 0.68
    const shaftStart = podiumH + 0.06
    const floors = 6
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
                <BlockDContent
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

function BlockDContent({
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
        const spandrels: BoxInstance[] = []
        const verticalFins: BoxInstance[] = []
        const railings: BoxInstance[] = []
        const windowGlows: BoxInstance[] = []
        const glassPanes: BoxInstance[] = []

        const coreW = width - 0.16
        const coreD = depth - 0.16
        const frontCols = 4
        const sideCols = 3
        const bayW = width / frontCols
        const sideBayD = depth / sideCols
        const shaftH = height - shaftStart
        const shaftMidY = shaftStart + shaftH / 2

        // Closely spaced strong uninterrupted vertical minimalist fins
        for (let c = 0; c <= frontCols; c++) {
            const x = -width / 2 + (c * width) / frontCols
            const isCorner = c === 0 || c === frontCols
            verticalFins.push(
                {
                    position: [x, shaftMidY, depth / 2 + 0.015],
                    scale: [isCorner ? 0.11 : 0.068, shaftH + 0.08, 0.15],
                },
                {
                    position: [x, shaftMidY, -depth / 2 - 0.015],
                    scale: [isCorner ? 0.11 : 0.068, shaftH + 0.08, 0.15],
                }
            )
        }

        for (let c = 1; c < sideCols; c++) {
            const z = -depth / 2 + (c * depth) / sideCols
            verticalFins.push(
                {
                    position: [width / 2 + 0.015, shaftMidY, z],
                    scale: [0.14, shaftH + 0.08, 0.065],
                },
                {
                    position: [-width / 2 - 0.015, shaftMidY, z],
                    scale: [0.14, shaftH + 0.08, 0.065],
                }
            )
        }

        for (let f = 0; f < floors; f++) {
            const floorBaseY = shaftStart + f * floorH
            const winY = floorBaseY + floorH * 0.52
            const winH = floorH * 0.74

            // Recessed subtle dark spandrel bands sitting behind the vertical fins
            spandrels.push({
                position: [0, floorBaseY + floorH - 0.03, 0],
                scale: [width - 0.04, 0.065, depth - 0.04],
            })

            // Front & Back narrow floor-to-ceiling slots + flush inset loggia bars
            for (let c = 0; c < frontCols; c++) {
                const bx = -width / 2 + (c + 0.5) * bayW
                const paneW = bayW * 0.74
                const isLoggia = c === 1 || c === 2

                for (const dir of [1, -1] as const) {
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 3 : 0,
                        highlighted
                    )

                    windowGlows.push({
                        position: [bx, winY, dir * (coreD / 2 + 0.005)],
                        scale: [paneW * 0.88, winH * 0.9, 0.02],
                        color: glowColor,
                        revealOrder: 0.14 + (f / floors) * 0.5 + ((c % 4) / 4) * 0.14,
                    })
                    glassPanes.push({
                        position: [bx, winY, dir * (coreD / 2 + 0.024)],
                        scale: [paneW, winH, 0.016],
                    })

                    // Minimalist flush inset metal horizontal balustrade bars on center loggias
                    if (isLoggia) {
                        railings.push(
                            {
                                position: [bx, floorBaseY + 0.18, dir * (depth / 2 - 0.015)],
                                scale: [paneW * 0.92, 0.016, 0.02],
                            },
                            {
                                position: [bx, floorBaseY + 0.1, dir * (depth / 2 - 0.015)],
                                scale: [paneW * 0.92, 0.012, 0.018],
                            }
                        )
                    }
                }
            }

            // Left & Right side minimalist slots
            for (let c = 0; c < sideCols; c++) {
                const bz = -depth / 2 + (c + 0.5) * sideBayD
                const paneD = sideBayD * 0.72
                for (const dir of [1, -1] as const) {
                    const glowColor = getFixedWindowGlowColor(
                        lightPattern,
                        f,
                        c,
                        dir > 0 ? 4 : 1,
                        highlighted
                    )

                    windowGlows.push({
                        position: [dir * (coreW / 2 + 0.005), winY, bz],
                        scale: [0.02, winH * 0.9, paneD * 0.88],
                        color: glowColor,
                        revealOrder: 0.14 + (f / floors) * 0.5 + ((c % 3) / 3) * 0.14,
                    })
                    glassPanes.push({
                        position: [dir * (coreW / 2 + 0.024), winY, bz],
                        scale: [0.016, winH, paneD],
                    })
                }
            }
        }

        return {
            coreW,
            coreD,
            spandrels,
            verticalFins,
            railings,
            windowGlows,
            glassPanes,
        }
    }, [width, height, depth, shaftStart, floors, floorH, lightPattern, highlighted])

    return (
        <>
            {/* Minimalist Recessed Entry Pavilion */}
            <LobbyPodium
                width={width}
                depth={depth}
                podiumHeight={podiumH}
                stoneColor="#1B335C"
                canopyColor="#0B1426"
                accentColor="#1B335C"
                highlighted={highlighted}
                canopyDepth={0.28}
                canopyWidthRatio={0.55}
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
                    color={highlighted ? '#234A7C' : color}
                    roughness={0.44}
                    metalness={0.34}
                    emissive="#1B335C"
                    emissiveIntensity={highlighted ? 0.55 : 0.12}
                />
            </mesh>

            {/* Recessed Spandrel Bands */}
            <InstancedBoxes
                items={geometryData.spandrels}
                color="#0B1426"
                roughness={0.55}
                metalness={0.3}
            />

            {/* Strong Continuous Vertical Architectural Fins */}
            <InstancedBoxes
                items={geometryData.verticalFins}
                color={highlighted ? '#234A7C' : '#2D5C9E'}
                roughness={0.36}
                metalness={0.52}
                castShadow
            />

            {/* Flush Minimalist Loggia Metal Railings */}
            <InstancedBoxes
                items={geometryData.railings}
                color="#1B335C"
                roughness={0.3}
                metalness={0.78}
            />

            {/* Restrained Warm Nocturnal Window Lighting */}
            <InstancedBoxes
                items={geometryData.windowGlows}
                useInstanceColor
                unlit
                ambientLife={ambientLife}
                introStateRef={introStateRef}
                forceLit={highlighted}
            />

            {/* Deep-Recessed Blue-Green Glass */}
            <InstancedBoxes
                items={geometryData.glassPanes}
                color="#234A7C"
                glass
                opacity={0.46}
                roughness={0.08}
                metalness={0.38}
            />

            {/* Minimalist Cantilevered Roof Blade & Shadow Reveal */}
            <mesh position={[0, height - 0.01, 0]}>
                <boxGeometry args={[width - 0.04, 0.06, depth - 0.04]} />
                <meshStandardMaterial color="#0B1426" roughness={0.6} />
            </mesh>
            <mesh position={[0, height + 0.06, 0]} castShadow receiveShadow>
                <boxGeometry args={[width + 0.2, 0.075, depth + 0.2]} />
                <meshStandardMaterial color="#1B335C" roughness={0.38} metalness={0.48} />
            </mesh>
            <mesh position={[0, height + 0.21, 0]} castShadow>
                <boxGeometry args={[width * 0.46, 0.22, depth * 0.5]} />
                <meshStandardMaterial color="#1B335C" roughness={0.48} metalness={0.4} />
            </mesh>
            <mesh position={[0, height + 0.38, 0]}>
                <sphereGeometry args={[0.055, 12, 12]} />
                <meshBasicMaterial color="#1B335C" />
            </mesh>
        </>
    )
}
