import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { IntroVisualState } from './introTypes'

function createSignTexture(lightsOn = false): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 192
    const ctx = canvas.getContext('2d')
    if (ctx) {
        const background = lightsOn ? '#EAF2FF' : '#0B1426'
        const accent = lightsOn ? '#3155D9' : '#1B335C'
        const title = lightsOn ? '#172554' : '#1B335C'
        const subtitle = lightsOn ? '#3155D9' : '#2D5C9E'

        ctx.fillStyle = background
        ctx.fillRect(0, 0, 512, 192)

        // Subtle border accent
        ctx.strokeStyle = accent
        ctx.lineWidth = 4
        ctx.strokeRect(10, 10, 492, 172)

        // Crescent moon emblem on left
        ctx.fillStyle = accent
        ctx.beginPath()
        ctx.arc(82, 96, 36, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = background
        ctx.beginPath()
        ctx.arc(96, 86, 30, 0, Math.PI * 2)
        ctx.fill()

        // Main title
        ctx.fillStyle = title
        ctx.font = 'bold 50px "Segoe UI", Arial, sans-serif'
        ctx.textBaseline = 'middle'
        ctx.fillText('BLUE MOON', 140, 82)

        // Subtitle
        ctx.fillStyle = subtitle
        ctx.font = '600 20px "Segoe UI", Arial, sans-serif'
        ctx.fillText('LUXURY RESIDENCES', 142, 132)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
}

export function ApartmentEntrance({
    introStateRef,
    snowEnabled = true,
    lightsOn = false,
}: {
    introStateRef?: RefObject<IntroVisualState>
    snowEnabled?: boolean
    lightsOn?: boolean
}) {
    const signTexture = useMemo(() => createSignTexture(lightsOn), [lightsOn])
    const signMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const canopyLightMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const uplightMatRef = useRef<THREE.MeshBasicMaterial>(null)
    const entranceLightRef = useRef<THREE.PointLight>(null)
    const lastFactorRef = useRef<number>(-1)

    useFrame(() => {
        if (!introStateRef) return
        const factor = introStateRef.current.entranceFactor
        if (Math.abs(factor - lastFactorRef.current) < 0.002) return
        lastFactorRef.current = factor
        if (signMatRef.current) signMatRef.current.opacity = lightsOn ? 0.92 : factor
        if (canopyLightMatRef.current) canopyLightMatRef.current.opacity = factor
        if (uplightMatRef.current) uplightMatRef.current.opacity = factor
        if (entranceLightRef.current) entranceLightRef.current.intensity = 3.6 * factor
    })

    useEffect(() => {
        return () => {
            signTexture.dispose()
        }
    }, [signTexture])

    return (
        <group name="apartment-entrance">
            {/* Entrance Driveway Apron connecting Main Boulevard to Drop-Off Court */}
            <mesh position={[0.35, -0.025, 2.7]} receiveShadow>
                <boxGeometry args={[1.92, 0.022, 1.32]} />
                <meshStandardMaterial color="#0B1426" roughness={0.55} metalness={0.14} />
            </mesh>

            {/* Drop-Off Plaza Paving between Block B and Block C */}
            <mesh position={[0.35, -0.015, 1.75]} receiveShadow>
                <boxGeometry args={[4.4, 0.022, 1.05]} />
                <meshStandardMaterial color="#0B1426" roughness={0.62} metalness={0.12} />
            </mesh>

            {/* Central Drop-Off Island Curb & Warm LED Perimeter */}
            <mesh position={[0.35, 0.025, 1.75]} castShadow receiveShadow>
                <boxGeometry args={[1.15, 0.06, 0.45]} />
                <meshStandardMaterial color="#1B335C" roughness={0.55} metalness={0.2} />
            </mesh>
            {snowEnabled ? (
                <mesh position={[0.35, 0.058, 1.75]}>
                    <boxGeometry args={[1.08, 0.008, 0.39]} />
                    <meshStandardMaterial
                        color="#4C8FD9"
                        roughness={0.95}
                        transparent
                        opacity={0.36}
                        depthWrite={false}
                    />
                </mesh>
            ) : null}
            <mesh position={[0.35, 0.004, 1.75]}>
                <boxGeometry args={[1.19, 0.014, 0.49]} />
                <meshBasicMaterial color="#1B335C" />
            </mesh>

            {/* Entrance Portal Pillars */}
            {[-0.78, 1.48].map((px) => (
                <group key={px} position={[px, 0, 2.75]}>
                    {/* Stone Pillar Core */}
                    <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
                        <boxGeometry args={[0.24, 1.04, 0.44]} />
                        <meshStandardMaterial color="#1B335C" roughness={0.45} metalness={0.35} />
                    </mesh>
                    {snowEnabled ? (
                        <mesh position={[0, 1.044, 0]}>
                            <boxGeometry args={[0.21, 0.008, 0.4]} />
                            <meshStandardMaterial
                                color="#4C8FD9"
                                roughness={0.95}
                                transparent
                                opacity={0.38}
                                depthWrite={false}
                            />
                        </mesh>
                    ) : null}
                    {/* Pillar Base Plinth */}
                    <mesh position={[0, 0.05, 0]} receiveShadow>
                        <boxGeometry args={[0.3, 0.1, 0.5]} />
                        <meshStandardMaterial color="#0B1426" metalness={0.4} />
                    </mesh>
                    {/* Vertical Warm Accent Strip on Front Face */}
                    <mesh position={[0, 0.52, 0.225]}>
                        <boxGeometry args={[0.04, 0.84, 0.015]} />
                        <meshBasicMaterial color="#1B335C" />
                    </mesh>
                </group>
            ))}

            {/* Cantilevered Architectural Entrance Canopy */}
            <group position={[0.35, 1.06, 2.75]}>
                {/* Main Canopy Roof */}
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[3.1, 0.11, 1.02]} />
                    <meshStandardMaterial color="#1B335C" roughness={0.38} metalness={0.55} />
                </mesh>
                {snowEnabled ? (
                    <mesh position={[0, 0.059, 0]}>
                        <boxGeometry args={[3.02, 0.01, 0.94]} />
                        <meshStandardMaterial
                            color="#4C8FD9"
                            roughness={0.95}
                            transparent
                            opacity={0.42}
                            depthWrite={false}
                        />
                    </mesh>
                ) : null}
                {/* Brushed Copper/Orange Trim Band */}
                <mesh position={[0, 0.01, 0.515]}>
                    <boxGeometry args={[3.12, 0.032, 0.02]} />
                    <meshBasicMaterial color="#1B335C" />
                </mesh>
                {/* Recessed Under-Canopy Warm Lighting Panel */}
                <mesh position={[0, -0.058, 0]}>
                    <boxGeometry args={[2.3, 0.01, 0.58]} />
                    <meshBasicMaterial
                        ref={canopyLightMatRef}
                        color="#1B335C"
                        transparent
                        opacity={introStateRef ? introStateRef.current.entranceFactor : 1}
                    />
                </mesh>
            </group>

            {/* Automated Barrier Gates (Inbound & Outbound) */}
            {[-0.56, 1.26].map((bx, idx) => (
                <group key={bx} position={[bx, 0, 2.68]}>
                    {/* Pedestal */}
                    <mesh position={[0, 0.17, 0]} castShadow>
                        <boxGeometry args={[0.1, 0.34, 0.12]} />
                        <meshStandardMaterial color="#1B335C" metalness={0.6} roughness={0.35} />
                    </mesh>
                    {/* Boom Arm extending inward */}
                    <mesh position={[idx === 0 ? 0.38 : -0.38, 0.29, 0]}>
                        <boxGeometry args={[0.72, 0.025, 0.025]} />
                        <meshStandardMaterial color="#4C8FD9" roughness={0.4} />
                    </mesh>
                    {/* Glowing Safety Strip on Boom Arm */}
                    <mesh position={[idx === 0 ? 0.38 : -0.38, 0.29, 0.015]}>
                        <boxGeometry args={[0.64, 0.012, 0.008]} />
                        <meshBasicMaterial color="#1B335C" />
                    </mesh>
                </group>
            ))}

            {/* Security Booth (Guardhouse) */}
            <group position={[-1.55, 0.02, 2.65]}>
                {/* Concrete Base */}
                <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
                    <boxGeometry args={[0.88, 0.26, 0.84]} />
                    <meshStandardMaterial color="#1B335C" roughness={0.55} metalness={0.25} />
                </mesh>
                {/* Interior Warm Glow Core */}
                <mesh position={[0, 0.45, 0]}>
                    <boxGeometry args={[0.68, 0.36, 0.64]} />
                    <meshBasicMaterial color="#1B335C" transparent opacity={0.42} />
                </mesh>
                {/* Wrap-around Glazing */}
                <mesh position={[0, 0.46, 0]}>
                    <boxGeometry args={[0.8, 0.42, 0.76]} />
                    <meshPhysicalMaterial
                        color="#2D5C9E"
                        transparent
                        opacity={0.48}
                        roughness={0.12}
                        metalness={0.35}
                    />
                </mesh>
                {/* Corner Mullions */}
                {[
                    [-0.39, -0.37],
                    [0.39, -0.37],
                    [-0.39, 0.37],
                    [0.39, 0.37],
                ].map(([mx, mz], i) => (
                    <mesh key={i} position={[mx, 0.46, mz]}>
                        <boxGeometry args={[0.05, 0.44, 0.05]} />
                        <meshStandardMaterial color="#0B1426" metalness={0.7} />
                    </mesh>
                ))}
                {/* Overhanging Booth Roof */}
                <mesh position={[0, 0.71, 0]} castShadow>
                    <boxGeometry args={[1.08, 0.08, 1.04]} />
                    <meshStandardMaterial color="#1B335C" metalness={0.55} roughness={0.35} />
                </mesh>
                {/* Roof Warm Trim */}
                <mesh position={[0, 0.665, 0]}>
                    <boxGeometry args={[0.96, 0.015, 0.92]} />
                    <meshBasicMaterial color="#1B335C" />
                </mesh>
            </group>

            {/* Apartment Complex Monument Sign Wall (BLUE MOON) */}
            <group position={[2.42, 0.02, 2.82]}>
                {/* Plinth */}
                <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
                    <boxGeometry args={[1.66, 0.1, 0.3]} />
                    <meshStandardMaterial color="#0B1426" roughness={0.6} />
                </mesh>
                {/* Main Stone Wall */}
                <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
                    <boxGeometry args={[1.54, 0.56, 0.16]} />
                    <meshStandardMaterial color="#1B335C" roughness={0.45} metalness={0.3} />
                </mesh>
                {/* Front Backlit Signage Faceplate */}
                <mesh position={[0, 0.37, 0.085]}>
                    <planeGeometry args={[1.42, 0.48]} />
                    <meshBasicMaterial
                        ref={signMatRef}
                        map={signTexture}
                        transparent
                        opacity={introStateRef ? introStateRef.current.entranceFactor : 1}
                    />
                </mesh>
                {/* Uplight Bar at Base */}
                <mesh position={[0, 0.105, 0.11]}>
                    <boxGeometry args={[1.38, 0.018, 0.03]} />
                    <meshBasicMaterial
                        ref={uplightMatRef}
                        color="#1B335C"
                        transparent
                        opacity={introStateRef ? introStateRef.current.entranceFactor : 1}
                    />
                </mesh>
            </group>

            {/* Entrance Feature Lighting */}
            <pointLight
                ref={entranceLightRef}
                position={[0.35, 0.92, 2.75]}
                color="#1B335C"
                intensity={introStateRef ? 3.6 * introStateRef.current.entranceFactor : 3.6}
                distance={7}
                decay={2}
            />
        </group>
    )
}
