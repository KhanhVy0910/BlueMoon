import { useCallback, useEffect, useRef, useState } from 'react'
import type { ComponentRef, RefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import { Building } from './Building'
import { LIGHT_PATTERN_COUNT } from './BuildingShared'
import { RoadSystem } from './RoadSystem'
import { StreetLights } from './StreetLights'
import { Landscaping } from './Landscaping'
import { ApartmentEntrance } from './ApartmentEntrance'
import { BackgroundCity } from './BackgroundCity'
import { CityTraffic } from './CityTraffic'
import { AtmosphericParticles } from './AtmosphericParticles'
import { SkyFireworks, type FireworkSpec } from './SkyFireworks'
import { BlueMoonLoader } from '../PageLoader'
import { BrandLogoIcon } from '../BrandIcons'
import { GRAPHICS_MODE_CONFIGS, type GraphicsMode } from '../../lib/graphicsSettings'
import {
    CAMERA_PRESETS,
    DESKTOP_SHOTS,
    HOME_CAMERA_POSITION,
    HOME_CAMERA_TARGET,
    INTRO_START_POSITION,
    INTRO_START_TARGET,
    createInitialVisualState,
} from './introTypes'
import type { IntroPhase, IntroVisualState } from './introTypes'

export type CitySceneMode = 'intro' | 'ambient' | 'interactive' | 'background'

type ControlsRef = RefObject<ComponentRef<typeof OrbitControls> | null>

const BUILDINGS = [
    { name: 'Block A', position: [-4, 0, 0] as [number, number, number], width: 2.1, height: 5.5, depth: 1.8, color: '#351E28' },
    { name: 'Block B', position: [-1.2, 0, -0.8] as [number, number, number], width: 2.3, height: 7.5, depth: 1.8, color: '#351E28' },
    { name: 'Block C', position: [2, 0, 0] as [number, number, number], width: 2.1, height: 6, depth: 1.8, color: '#351E28' },
    { name: 'Block D', position: [4.8, 0, -1] as [number, number, number], width: 1.8, height: 4.5, depth: 1.7, color: '#351E28' },
]

const ROOF_SNOW_CAPS: readonly { position: [number, number, number]; size: [number, number, number] }[] = [
    // Block A parapet deck + mechanical penthouse
    { position: [-4, 5.605, 0], size: [2.16, 0.01, 1.86] },
    { position: [-4, 5.965, 0], size: [1.14, 0.01, 1.0] },
    // Block B lower deck + crown halo + core
    { position: [-1.2, 7.625, -0.8], size: [2.44, 0.01, 1.94] },
    { position: [-1.2, 8.145, -0.8], size: [2.32, 0.01, 1.6] },
    { position: [-1.2, 8.355, -0.88], size: [0.78, 0.01, 0.6] },
    // Block C terrace + penthouse
    { position: [2, 6.105, 0], size: [2.18, 0.01, 1.88] },
    { position: [2, 6.415, -0.15], size: [1.04, 0.01, 0.77] },
    // Block D roof blade + penthouse
    { position: [4.8, 4.602, -1], size: [1.94, 0.01, 1.84] },
    { position: [4.8, 4.825, -1], size: [0.78, 0.01, 0.8] },
]

const COMPACT_INTRO_SHOTS = [
    {
        id: 'establishing' as IntroPhase,
        duration: 1.5,
        endPosition: [-8.0, 5.6, 13.5] as [number, number, number],
        endTarget: [0.0, 2.8, 0.0] as [number, number, number],
        ease: 'power1.inOut',
    },
    {
        id: 'community-orbit' as IntroPhase,
        duration: 1.9,
        endPosition: [10.0, 6.2, 11.5] as [number, number, number],
        endTarget: [0.2, 3.0, 0.0] as [number, number, number],
        ease: 'sine.inOut',
    },
    {
        id: 'hero-view' as IntroPhase,
        duration: 1.3,
        endPosition: HOME_CAMERA_POSITION,
        endTarget: HOME_CAMERA_TARGET,
        ease: 'power2.out',
    },
]

type IntroDirectorProps = {
    mode: CitySceneMode
    sceneReady: boolean
    compactMode: boolean
    graphicsMode: GraphicsMode
    reducedMotion: boolean
    onIntroComplete: () => void
    controlsRef: ControlsRef
    accelerateRef: RefObject<(() => void) | null>
    moveToPresetRef: RefObject<((pos: [number, number, number], target: [number, number, number]) => void) | null>
    resetCameraRef: RefObject<(() => void) | null>
}

function IntroDirector({
    mode,
    sceneReady,
    compactMode,
    graphicsMode,
    reducedMotion,
    onIntroComplete,
    controlsRef,
    accelerateRef,
    moveToPresetRef,
    resetCameraRef,
}: IntroDirectorProps) {
    const graphics = GRAPHICS_MODE_CONFIGS[graphicsMode]
    const camera = useThree((state) => state.camera)
    const invalidate = useThree((state) => state.invalidate)
    const timelineRef = useRef<gsap.core.Timeline | null>(null)
    const presetTweenRef = useRef<gsap.core.Tween | null>(null)
    const hasCompletedIntroRef = useRef<boolean>(mode !== 'intro' || graphics.skipIntro)
    const hasSnappedHomeRef = useRef<boolean>(false)
    const prevModeRef = useRef<CitySceneMode>(mode)
    const onIntroCompleteRef = useRef(onIntroComplete)
    onIntroCompleteRef.current = onIntroComplete
    const clickStreakRef = useRef<{ lastTime: number; count: number }>({ lastTime: 0, count: 0 })

    const snapToHomeView = useCallback(
        (enableControls: boolean) => {
            if (presetTweenRef.current) {
                presetTweenRef.current.kill()
                presetTweenRef.current = null
            }
            camera.position.set(...HOME_CAMERA_POSITION)
            camera.lookAt(...HOME_CAMERA_TARGET)

            const controls = controlsRef.current
            if (controls) {
                controls.object.position.set(...HOME_CAMERA_POSITION)
                controls.target.set(...HOME_CAMERA_TARGET)
                controls.enabled = enableControls
                controls.update()
                controls.saveState()
            }
            invalidate()
        },
        [camera, controlsRef, invalidate]
    )

    useEffect(() => {
        resetCameraRef.current = () => {
            if (presetTweenRef.current) {
                presetTweenRef.current.kill()
                presetTweenRef.current = null
            }
            const controls = controlsRef.current
            if (!controls) return
            controls.enabled = true
            controls.object.position.set(...HOME_CAMERA_POSITION)
            controls.target.set(...HOME_CAMERA_TARGET)
            controls.update()
            invalidate()
        }

        moveToPresetRef.current = (pos, target) => {
            if (!graphics.enableCameraAnimations) return
            if (presetTweenRef.current) {
                presetTweenRef.current.kill()
                presetTweenRef.current = null
            }
            const controls = controlsRef.current
            const startTarget = controls ? controls.target : new THREE.Vector3(...HOME_CAMERA_TARGET)
            const proxy = {
                px: camera.position.x,
                py: camera.position.y,
                pz: camera.position.z,
                tx: startTarget.x,
                ty: startTarget.y,
                tz: startTarget.z,
            }
            if (controls) controls.enabled = false

            presetTweenRef.current = gsap.to(proxy, {
                px: pos[0],
                py: pos[1],
                pz: pos[2],
                tx: target[0],
                ty: target[1],
                tz: target[2],
                duration: 0.85,
                ease: 'power2.inOut',
                onUpdate: () => {
                    camera.position.set(proxy.px, proxy.py, proxy.pz)
                    if (controls) controls.target.set(proxy.tx, proxy.ty, proxy.tz)
                    camera.lookAt(proxy.tx, proxy.ty, proxy.tz)
                    invalidate()
                },
                onComplete: () => {
                    presetTweenRef.current = null
                    if (controls) {
                        controls.enabled = true
                        controls.update()
                    }
                },
            })
        }

        return () => {
            resetCameraRef.current = null
            moveToPresetRef.current = null
            if (presetTweenRef.current) {
                presetTweenRef.current.kill()
                presetTweenRef.current = null
            }
        }
    }, [camera, controlsRef, graphics.enableCameraAnimations, invalidate, moveToPresetRef, resetCameraRef])

    // Play the 6-shot intro sequence only while in 'intro' mode under Full Experience
    useEffect(() => {
        if (!graphics.enableCameraAnimations) {
            if (timelineRef.current) {
                timelineRef.current.kill()
                timelineRef.current = null
            }
            if (presetTweenRef.current) {
                presetTweenRef.current.kill()
                presetTweenRef.current = null
            }
            hasCompletedIntroRef.current = true
            hasSnappedHomeRef.current = true
            snapToHomeView(false)
            if (mode === 'intro') {
                onIntroCompleteRef.current()
            }
            return
        }

        if (mode !== 'intro') {
            if (timelineRef.current) {
                timelineRef.current.kill()
                timelineRef.current = null
            }
            // If user skipped or transitioned out of intro/background, ensure camera sits cleanly at Home View
            if (
                !hasCompletedIntroRef.current ||
                !hasSnappedHomeRef.current ||
                (prevModeRef.current === 'background' && mode === 'interactive')
            ) {
                hasCompletedIntroRef.current = true
                hasSnappedHomeRef.current = true
                snapToHomeView(graphics.enableOrbitControls && mode === 'interactive')
            } else if (controlsRef.current) {
                controlsRef.current.enabled = graphics.enableOrbitControls && mode === 'interactive'
                invalidate()
            }
            prevModeRef.current = mode
            return
        }
        prevModeRef.current = mode

        if (!sceneReady) {
            return
        }

        if (reducedMotion) {
            hasCompletedIntroRef.current = false
        hasSnappedHomeRef.current = false
            snapToHomeView(false)
            const timer = window.setTimeout(() => {
                hasCompletedIntroRef.current = true
                onIntroCompleteRef.current()
            }, 1800)
            return () => window.clearTimeout(timer)
        }

        hasCompletedIntroRef.current = false
        hasSnappedHomeRef.current = false

        if (controlsRef.current) {
            controlsRef.current.object.position.set(...HOME_CAMERA_POSITION)
            controlsRef.current.target.set(...HOME_CAMERA_TARGET)
            controlsRef.current.saveState()
            controlsRef.current.enabled = false
        }

        const shots = compactMode ? COMPACT_INTRO_SHOTS : DESKTOP_SHOTS
        const startPos = compactMode ? ([-12.5, 9.0, 20.0] as [number, number, number]) : INTRO_START_POSITION
        const startTarget = compactMode ? ([0.0, 2.5, -1.0] as [number, number, number]) : INTRO_START_TARGET

        camera.position.set(...startPos)
        camera.lookAt(...startTarget)
        if (controlsRef.current) {
            controlsRef.current.target.set(...startTarget)
        }

        const camProxy = {
            px: startPos[0],
            py: startPos[1],
            pz: startPos[2],
            tx: startTarget[0],
            ty: startTarget[1],
            tz: startTarget[2],
        }

        const applyCameraProxy = () => {
            camera.position.set(camProxy.px, camProxy.py, camProxy.pz)
            if (controlsRef.current) {
                controlsRef.current.target.set(camProxy.tx, camProxy.ty, camProxy.tz)
            }
            camera.lookAt(camProxy.tx, camProxy.ty, camProxy.tz)
        }

        const tl = gsap.timeline()
        timelineRef.current = tl
        clickStreakRef.current = { lastTime: 0, count: 0 }

        accelerateRef.current = () => {
            if (!timelineRef.current) return
            const now = performance.now()
            const prev = clickStreakRef.current
            const isConsecutive = now - prev.lastTime <= 1000
            const nextCount = isConsecutive ? prev.count + 1 : 1
            clickStreakRef.current = { lastTime: now, count: nextCount }

            if (nextCount >= 2) {
                const targetScale = Math.min(1 + (nextCount - 1) * 1.5, 6)
                timelineRef.current.timeScale(
                    Math.max(timelineRef.current.timeScale(), targetScale)
                )
            }
        }

        shots.forEach((shot) => {
            tl.to(camProxy, {
                px: shot.endPosition[0],
                py: shot.endPosition[1],
                pz: shot.endPosition[2],
                tx: shot.endTarget[0],
                ty: shot.endTarget[1],
                tz: shot.endTarget[2],
                duration: shot.duration,
                ease: shot.ease,
                onUpdate: applyCameraProxy,
            })
        })

        tl.call(() => {
            timelineRef.current = null
            hasCompletedIntroRef.current = true
            hasSnappedHomeRef.current = true
            snapToHomeView(false)
            onIntroCompleteRef.current()
        })

        return () => {
            accelerateRef.current = null
            tl.kill()
            timelineRef.current = null
        }
    }, [mode, sceneReady, compactMode, graphics.enableCameraAnimations, graphics.enableOrbitControls, reducedMotion, camera, controlsRef, invalidate, snapToHomeView, accelerateRef])

    return null
}

const NIGHT_PALETTE_MAP: Record<string, string> = {
    '0b1426': '#1E1117',
    '0e1b2f': '#26161E',
    '132744': '#2E1A24',
    '172c4d': '#351E28',
    '1b335c': '#3F2531',
    '234a7c': '#543342',
    '2d5c9e': '#744854',
    '3155d9': '#D96344',
    '3f5d4d': '#8A967D',
    '4c8fd9': '#B8D6E8',
    '70c9ed': '#DCE465',
    '8a6a3a': '#D6C96E',
    '929db0': '#9AA58E',
}

const DAYLIGHT_COLOR_MAP: Record<string, string> = {
    '0b1426': '#4A313C',
    '0e1b2f': '#5C3F4B',
    '132744': '#6B4E5A',
    '172c4d': '#AEB8A0',
    '1b335c': '#E4E8DF',
    '234a7c': '#C4D2C2',
    '2d5c9e': '#9AC4DE',
    '3155d9': '#D96E52',
    '351e28': '#E8ECE3',
    '3f5d4d': '#AEB8A0',
    '4c8fd9': '#B9DDF2',
    '8a6a3a': '#D5DC8A',
    '929db0': '#BCC6B4',
}

function DaylightMaterialTint({ lightsOn }: { lightsOn: boolean }) {
    const scene = useThree((state) => state.scene)

    useEffect(() => {
        scene.traverse((object) => {
            const mesh = object as THREE.Mesh
            if (!('material' in mesh) || !mesh.material) return

            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            materials.forEach((material) => {
                const mat = material as THREE.MeshStandardMaterial
                if (!mat.color) return

                if (mat.userData.__bmOriginalColor === undefined) {
                    mat.userData.__bmOriginalColor = mat.color.getHexString()
                }
                const original = mat.userData.__bmOriginalColor as string
                const mappedColor = lightsOn ? DAYLIGHT_COLOR_MAP[original] : NIGHT_PALETTE_MAP[original]
                if (mappedColor) {
                    mat.color.set(mappedColor)
                }

                if (mat.emissive) {
                    if (mat.userData.__bmOriginalEmissive === undefined) {
                        mat.userData.__bmOriginalEmissive = mat.emissive.getHexString()
                    }
                    const originalEmissive = mat.userData.__bmOriginalEmissive as string
                    const mappedEmissive = NIGHT_PALETTE_MAP[originalEmissive]
                    if (mappedEmissive) {
                        mat.emissive.set(lightsOn ? '#000000' : mappedEmissive)
                    }
                }

                mat.needsUpdate = true
            })
        })
    }, [lightsOn, scene])

    return null
}

function City({
    controlsRef,
    accelerateRef,
    moveToPresetRef,
    resetCameraRef,
    mode,
    lightsOn,
    snowEnabled,
    sceneReady,
    compactMode,
    graphicsMode,
    reducedMotion,
    onIntroComplete,
}: {
    controlsRef: ControlsRef
    accelerateRef: RefObject<(() => void) | null>
    moveToPresetRef: RefObject<((pos: [number, number, number], target: [number, number, number]) => void) | null>
    resetCameraRef: RefObject<(() => void) | null>
    mode: CitySceneMode
    lightsOn: boolean
    snowEnabled: boolean
    sceneReady: boolean
    compactMode: boolean
    graphicsMode: GraphicsMode
    reducedMotion: boolean
    onIntroComplete: () => void
}) {
    const graphics = GRAPHICS_MODE_CONFIGS[graphicsMode]
    const camera = useThree((state) => state.camera)
    const invalidate = useThree((state) => state.invalidate)
    const [selected, setSelected] = useState<string | null>(null)
    const [lightPattern, setLightPattern] = useState<number>(0)
    const [fireworks, setFireworks] = useState<FireworkSpec[]>([])
    const fireworkIdRef = useRef(0)

    const introStateRef = useRef<IntroVisualState>(createInitialVisualState())
    const interactive = graphics.enableOrbitControls && mode === 'interactive'
    const pauseAmbient =
        reducedMotion ||
        !graphics.enableAmbientEffects ||
        mode === 'ambient'

    // Subtle cinematic drone glide while on the login screen so the city feels like a live background video
    useFrame((state) => {
        if (mode !== 'background' || !graphics.enableCameraAnimations || reducedMotion) return
        const t = state.clock.elapsedTime
        camera.position.set(
            HOME_CAMERA_POSITION[0] + Math.sin(t * 0.14) * 2.1,
            HOME_CAMERA_POSITION[1] + Math.sin(t * 0.1) * 0.35,
            HOME_CAMERA_POSITION[2] + Math.cos(t * 0.12) * 0.7
        )
        camera.lookAt(...HOME_CAMERA_TARGET)
    })

    useEffect(() => {
        // Light UI uses a daylight city; dark UI keeps the illuminated night scene.
        introStateRef.current.ambientFactor = 1
        introStateRef.current.windowFactor = lightsOn ? 0.2 : 1
        introStateRef.current.streetFactor = lightsOn ? 0.08 : 1
        introStateRef.current.entranceFactor = lightsOn ? 0.2 : 1
        introStateRef.current.backgroundFactor = lightsOn ? 0.08 : 1
        invalidate()
    }, [graphicsMode, lightsOn, mode, invalidate])

    useEffect(() => {
        if (!interactive) {
            document.body.style.cursor = 'auto'
            setFireworks([])
        }
    }, [interactive])

    const handleCycleLights = useCallback(() => {
        if (!interactive) return
        setLightPattern((prev) => (prev + 1) % LIGHT_PATTERN_COUNT)
    }, [interactive])

    const handleSelect = useCallback(
        (name: string) => {
            if (!interactive) return
            setSelected((prev) => (prev === name ? null : name))
        },
        [interactive]
    )

    const handleSkyClick = useCallback(
        (event: ThreeEvent<MouseEvent>) => {
            if (!interactive || event.delta > 5) return
            // Only trigger fireworks for clicks above the horizon in the open night sky
            if (event.point.y < 1.0) return

            event.stopPropagation()
            const spawn = event.ray.origin
                .clone()
                .addScaledVector(event.ray.direction, 22)
            const id = ++fireworkIdRef.current
            const paletteIndex = id % 3

            setFireworks((prev) => [
                ...prev.slice(-5),
                {
                    id,
                    position: [spawn.x, Math.max(spawn.y, 3.0), spawn.z],
                    paletteIndex,
                },
            ])
        },
        [interactive]
    )

    const handleFireworkComplete = useCallback((id: number) => {
        setFireworks((prev) => prev.filter((fw) => fw.id !== id))
    }, [])

    const handleControlsChange = useCallback(() => {
        const controls = controlsRef.current
        if (!controls || !controls.enabled) return

        // Keep orbit/pan target within the front courtyard so users cannot pan behind the towers
        const prevTx = controls.target.x
        const prevTy = controls.target.y
        const prevTz = controls.target.z

        const nextTx = THREE.MathUtils.clamp(prevTx, -5.0, 5.0)
        const nextTy = THREE.MathUtils.clamp(prevTy, 1.1, 7.5)
        const nextTz = THREE.MathUtils.clamp(prevTz, -1.0, 3.2)

        if (nextTx !== prevTx || nextTy !== prevTy || nextTz !== prevTz) {
            controls.object.position.x += nextTx - prevTx
            controls.object.position.y += nextTy - prevTy
            controls.object.position.z += nextTz - prevTz
            controls.target.set(nextTx, nextTy, nextTz)
        }

        // Guarantee camera never crosses behind the main apartment blocks or below ground
        let clampedCam = false
        if (controls.object.position.z < 2.2) {
            controls.object.position.z = 2.2
            clampedCam = true
        }
        if (controls.object.position.y < 1.35) {
            controls.object.position.y = 1.35
            clampedCam = true
        }
        if (clampedCam) {
            controls.object.lookAt(controls.target)
        }
    }, [controlsRef])

    return (
        <>
            <IntroDirector
                mode={mode}
                sceneReady={sceneReady}
                compactMode={compactMode}
                graphicsMode={graphicsMode}
                reducedMotion={reducedMotion}
                onIntroComplete={onIntroComplete}
                controlsRef={controlsRef}
                accelerateRef={accelerateRef}
                moveToPresetRef={moveToPresetRef}
                resetCameraRef={resetCameraRef}
            />

            {/* Ambient & Atmospheric Lighting (Daytime vs Nighttime) */}
            <ambientLight intensity={lightsOn ? 0.98 : 0.62} color={lightsOn ? '#FFFFFF' : '#AEB8A0'} />
            <hemisphereLight
                args={[
                    lightsOn ? '#D7EFFF' : '#523040',
                    lightsOn ? '#AEB8A0' : '#26151D',
                    lightsOn ? 0.95 : 0.55,
                ]}
            />

            <directionalLight
                position={lightsOn ? [14, 22, 16] : [8, 13, 8]}
                intensity={lightsOn ? 1.85 : 1.5}
                color={lightsOn ? '#FFFDF5' : '#FFD4C7'}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-15}
                shadow-camera-right={15}
                shadow-camera-top={15}
                shadow-camera-bottom={-15}
                shadow-camera-near={1}
                shadow-camera-far={42}
                shadow-bias={-0.0004}
            />

            {!lightsOn ? (
                <>
                    <pointLight
                        position={[-4, 7, 3]}
                        color="#FF5C34"
                        intensity={9}
                        distance={22}
                    />
                    <pointLight
                        position={[5, 6, 4]}
                        color="#E9F056"
                        intensity={5}
                        distance={18}
                    />
                    <Stars
                        radius={70}
                        depth={40}
                        count={1200}
                        factor={3}
                        saturation={0.25}
                        fade
                        speed={pauseAmbient ? 0 : 0.5}
                    />
                </>
            ) : null}

            {/* Base Ground */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.05, 0]}
                receiveShadow
            >
                <planeGeometry args={[200, 200]} />
                <meshStandardMaterial color={lightsOn ? '#D6E0CF' : '#1E1117'} roughness={0.92} />
            </mesh>

            {/* Invisible Sky Click Dome for Fireworks */}
            {interactive ? (
                <mesh onClick={handleSkyClick}>
                    <sphereGeometry args={[72, 20, 14]} />
                    <meshBasicMaterial
                        side={THREE.BackSide}
                        transparent
                        opacity={0}
                        depthWrite={false}
                    />
                </mesh>
            ) : null}

            <SkyFireworks fireworks={fireworks} onComplete={handleFireworkComplete} />

            {/* Urban Environment & Living City Systems */}
            <RoadSystem snowEnabled={snowEnabled} lightsOn={lightsOn} />
            <StreetLights introStateRef={introStateRef} />
            <Landscaping
                reducedMotion={pauseAmbient || !graphics.enableLandscapingAnimation}
                snowEnabled={snowEnabled}
            />
            <ApartmentEntrance introStateRef={introStateRef} snowEnabled={snowEnabled} lightsOn={lightsOn} />
            <CityTraffic reducedMotion={pauseAmbient || !graphics.enableTraffic} />
            {graphics.enableAtmosphericParticles ? (
                <AtmosphericParticles
                    count={compactMode ? 45 : 85}
                    reducedMotion={pauseAmbient}
                />
            ) : null}
            <BackgroundCity
                lightPattern={lightPattern}
                interactive={interactive}
                introStateRef={introStateRef}
                onCycleLights={handleCycleLights}
                lightsOn={lightsOn}
            />

            {/* Four Main Apartment Buildings */}
            {BUILDINGS.map((building) => (
                <Building
                    key={building.name}
                    {...building}
                    selected={selected}
                    lightPattern={lightPattern}
                    interactive={interactive}
                    ambientLife={!pauseAmbient && graphics.enableWindowTwinkle}
                    introStateRef={introStateRef}
                    onSelect={handleSelect}
                />
            ))}

            {/* Light Snow Dusting on Building Roofs */}
            {snowEnabled ? (
                <group name="building-roof-snow-dusting">
                    {ROOF_SNOW_CAPS.map((cap, idx) => (
                        <mesh key={idx} position={cap.position}>
                            <boxGeometry args={cap.size} />
                            <meshStandardMaterial
                                color="#D7EFFF"
                                roughness={0.95}
                                transparent
                                opacity={0.38}
                                depthWrite={false}
                            />
                        </mesh>
                    ))}
                </group>
            ) : null}

            {/* Camera Controls (restricted to front hemisphere of the complex) */}
            <OrbitControls
                ref={controlsRef}
                makeDefault
                enabled={interactive}
                target={HOME_CAMERA_TARGET}
                enableDamping={graphics.enableOrbitControls}
                dampingFactor={0.06}
                rotateSpeed={0.8}
                minDistance={5.4}
                maxDistance={31.5}
                minAzimuthAngle={-Math.PI / 3}
                maxAzimuthAngle={Math.PI / 3}
                minPolarAngle={Math.PI / 4.5}
                maxPolarAngle={Math.PI / 2.08}
                enablePan
                panSpeed={0.5}
                onChange={handleControlsChange}
            />
        </>
    )
}

export type CitySceneProps = {
    mode: CitySceneMode
    lightsOn?: boolean
    snowEnabled?: boolean
    compactMode?: boolean
    graphicsMode?: GraphicsMode
    reducedMotion?: boolean
    onIntroComplete?: () => void
    onSkipIntro?: () => void
}

export function CityScene({
    mode,
    lightsOn = false,
    snowEnabled = true,
    compactMode = false,
    graphicsMode = 'full',
    reducedMotion = false,
    onIntroComplete,
    onSkipIntro,
}: CitySceneProps) {
    const graphics = GRAPHICS_MODE_CONFIGS[graphicsMode]
    const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null)
    const accelerateRef = useRef<(() => void) | null>(null)
    const moveToPresetRef = useRef<((pos: [number, number, number], target: [number, number, number]) => void) | null>(null)
    const resetCameraRef = useRef<(() => void) | null>(null)
    const presetIndexRef = useRef(0)
    const [sceneReady, setSceneReady] = useState(false)
    const noop = useCallback(() => {}, [])

    const handleCanvasCreated = useCallback(() => {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                setSceneReady(true)
            })
        })
    }, [])

    const handleSceneClick = useCallback(() => {
        if (mode === 'intro') {
            accelerateRef.current?.()
        }
    }, [mode])

    const handleStepPreset = useCallback((delta: -1 | 1) => {
        const nextIdx =
            (presetIndexRef.current + delta + CAMERA_PRESETS.length) % CAMERA_PRESETS.length
        presetIndexRef.current = nextIdx
        const preset = CAMERA_PRESETS[nextIdx]
        moveToPresetRef.current?.(preset.position, preset.target)
    }, [])

    const handleResetView = useCallback(() => {
        presetIndexRef.current = 0
        resetCameraRef.current?.()
    }, [])

    return (
        <div
            className={`bm-city-scene${mode === 'background' ? ' bm-city-scene--background' : ''}${mode === 'ambient' ? ' bm-city-scene--ambient' : ''}`}
            aria-hidden={mode === 'background'}
            onClick={handleSceneClick}
        >
            <Canvas
                shadows={false}
                dpr={compactMode ? [1, 1.25] : [1, 1.5]}
                frameloop={
                    graphics.frameloop === 'demand' || mode === 'ambient'
                        ? 'demand'
                        : 'always'
                }
                gl={{ antialias: true, alpha: false }}
                camera={{ position: HOME_CAMERA_POSITION, fov: 48 }}
                onCreated={handleCanvasCreated}
            >
                <color attach="background" args={[lightsOn ? '#D7EFFF' : '#26151D']} />
                <fog attach="fog" args={[lightsOn ? '#D7EFFF' : '#26151D', lightsOn ? 42 : 30, lightsOn ? 110 : 84]} />

                <City
                    controlsRef={controlsRef}
                    accelerateRef={accelerateRef}
                    moveToPresetRef={moveToPresetRef}
                    resetCameraRef={resetCameraRef}
                    mode={mode}
                    lightsOn={lightsOn}
                    snowEnabled={snowEnabled}
                    sceneReady={sceneReady}
                    compactMode={compactMode}
                    graphicsMode={graphicsMode}
                    reducedMotion={reducedMotion}
                    onIntroComplete={onIntroComplete ?? noop}
                />
                <DaylightMaterialTint lightsOn={lightsOn} />
            </Canvas>

            <BlueMoonLoader
                visible={!sceneReady}
                overlay
                label="Đang khởi tạo thành phố Blue Moon..."
            />

            {/* Stage 1 Intro Controls */}
            {mode === 'intro' && sceneReady && !graphics.skipIntro ? (
                <>
                    <div className="bm-intro-brand-pill" aria-hidden="true">
                        <span className="bm-brand-mark bm-intro-mark">
                            <BrandLogoIcon size={22} />
                        </span>
                        <div>
                            <div className="bm-intro-brand-title">
                                Blue <span>Moon</span>
                            </div>
                            <div className="bm-intro-brand-sub">Luxury Residential City</div>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="bm-intro-skip"
                        onClick={(e) => {
                            e.stopPropagation()
                            onSkipIntro?.()
                        }}
                        aria-label="Skip intro"
                    >
                        Skip Intro
                    </button>
                </>
            ) : null}

            {/* Stage 3 Bottom-Center Camera View Switcher & Reset (Full Experience only) */}
            {mode === 'interactive' && graphics.enableCameraAnimations ? (
                <div className="bm-camera-dock" role="group" aria-label="Điều khiển góc nhìn 3D">
                    <button
                        type="button"
                        className="bm-camera-dock-btn"
                        onClick={() => handleStepPreset(-1)}
                        aria-label="Góc nhìn trước"
                        title="Góc nhìn trước"
                    >
                        ‹
                    </button>
                    <button
                        type="button"
                        className="bm-camera-dock-btn bm-camera-dock-btn--reset"
                        onClick={handleResetView}
                        aria-label="Reset view"
                        title="Reset view"
                    >
                        ↺
                    </button>
                    <button
                        type="button"
                        className="bm-camera-dock-btn"
                        onClick={() => handleStepPreset(1)}
                        aria-label="Góc nhìn tiếp theo"
                        title="Góc nhìn tiếp theo"
                    >
                        ›
                    </button>
                </div>
            ) : null}
        </div>
    )
}
