export type IntroPhase =
    | 'establishing'
    | 'street-arrival'
    | 'architectural-reveal'
    | 'community-orbit'
    | 'welcome-home'
    | 'hero-view'
    | 'login-reveal'
    | 'completed'
    | 'skipped'

export type IntroVisualState = {
    ambientFactor: number
    windowFactor: number
    streetFactor: number
    entranceFactor: number
    backgroundFactor: number
    veilOpacity: number
}

export type CameraShotKeyframe = {
    id: Exclude<IntroPhase, 'login-reveal' | 'completed' | 'skipped'>
    duration: number
    endPosition: [number, number, number]
    endTarget: [number, number, number]
    ease: string
}

export const HOME_CAMERA_POSITION: [number, number, number] = [8, 5.2, 15]
export const HOME_CAMERA_TARGET: [number, number, number] = [0, 3.5, 0]

// Shot 01 starts from a high distant left three-quarter vantage point
export const INTRO_START_POSITION: [number, number, number] = [-18.0, 12.5, 22.0]
export const INTRO_START_TARGET: [number, number, number] = [0.0, 2.5, -1.0]

export const DESKTOP_SHOTS: readonly CameraShotKeyframe[] = [
    {
        // Shot 01 — Elevated Establishing Shot descending toward avenue (0.0s -> 1.6s)
        id: 'establishing',
        duration: 1.6,
        endPosition: [-11.5, 5.2, 11.5],
        endTarget: [-1.0, 2.2, 1.5],
        ease: 'power1.inOut',
    },
    {
        // Shot 02 — Low Street-Level Arrival gliding over Main Boulevard (1.6s -> 3.6s)
        id: 'street-arrival',
        duration: 2.0,
        endPosition: [-3.8, 1.75, 4.75],
        endTarget: [-0.8, 2.3, 0.2],
        ease: 'sine.inOut',
    },
    {
        // Shot 03 — Close Upward Architectural Reveal of Block B (3.6s -> 5.7s)
        id: 'architectural-reveal',
        duration: 2.1,
        endPosition: [0.4, 5.4, 4.2],
        endTarget: [-1.2, 7.2, -0.8],
        ease: 'power1.inOut',
    },
    {
        // Shot 04 — High Right Three-Quarter Orbit of all 4 towers (5.7s -> 8.1s)
        id: 'community-orbit',
        duration: 2.4,
        endPosition: [12.5, 7.2, 9.5],
        endTarget: [0.0, 2.8, 0.0],
        ease: 'sine.inOut',
    },
    {
        // Shot 05 — Low Eye-Level Welcome Home at Main Entrance (8.1s -> 9.6s)
        id: 'welcome-home',
        duration: 1.5,
        endPosition: [2.8, 1.9, 7.8],
        endTarget: [0.35, 1.15, 2.4],
        ease: 'power1.inOut',
    },
    {
        // Shot 06 — Hero View / Final Street View Home Composition (9.6s -> 11.0s)
        id: 'hero-view',
        duration: 1.4,
        endPosition: HOME_CAMERA_POSITION,
        endTarget: HOME_CAMERA_TARGET,
        ease: 'power2.out',
    },
]

export const CAMERA_PRESETS: readonly {
    id: string
    position: [number, number, number]
    target: [number, number, number]
}[] = [
    { id: 'hero-view', position: HOME_CAMERA_POSITION, target: HOME_CAMERA_TARGET },
    { id: 'establishing', position: INTRO_START_POSITION, target: INTRO_START_TARGET },
    { id: 'street-arrival', position: DESKTOP_SHOTS[1].endPosition, target: DESKTOP_SHOTS[1].endTarget },
    { id: 'architectural-reveal', position: DESKTOP_SHOTS[2].endPosition, target: DESKTOP_SHOTS[2].endTarget },
    { id: 'community-orbit', position: DESKTOP_SHOTS[3].endPosition, target: DESKTOP_SHOTS[3].endTarget },
    { id: 'welcome-home', position: DESKTOP_SHOTS[4].endPosition, target: DESKTOP_SHOTS[4].endTarget },
]

export function isIntroFinished(phase: IntroPhase): boolean {
    return phase === 'completed' || phase === 'skipped'
}

export function createInitialVisualState(): IntroVisualState {
    return {
        ambientFactor: 1,
        windowFactor: 1,
        streetFactor: 1,
        entranceFactor: 1,
        backgroundFactor: 1,
        veilOpacity: 0,
    }
}
