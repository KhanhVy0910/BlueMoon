import type { CSSProperties } from 'react'
import { useLightTheme } from '../lib/lightTheme'

export function BrandLogoIcon({ size = 24, style }: { size?: number; style?: CSSProperties }) {
  const { lightsOn } = useLightTheme()
  return (
    <img
      src={lightsOn ? '/logo-bm.png' : '/logo-bm-dark.png'}
      alt="Blue Moon"
      width={size}
      height={size}
      style={{
        display: 'block',
        width: size,
        height: size,
        objectFit: 'contain',
        ...style,
      }}
    />
  )
}

export function AiSparkIcon({ size = 20, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', ...style }}
      aria-hidden="true"
    >
      <path
        d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646Z"
        fill="currentColor"
      />
    </svg>
  )
}
