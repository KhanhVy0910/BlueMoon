import { useEffect, useRef, useState } from 'react'
import { Switch } from 'antd'
import {
  CheckCircleFilled,
  ReloadOutlined,
  SlidersOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import {
  GRAPHICS_MODE_CONFIGS,
  useGraphicsSettings,
  type GraphicsMode,
} from '../../lib/graphicsSettings'

const MODE_OPTIONS: GraphicsMode[] = ['full', 'lightweight']

function GraphicsSettingsBody({
  onSelectDone,
}: {
  onSelectDone?: () => void
}) {
  const {
    mode,
    isAuto,
    autoMode,
    isMobile,
    snowfallEnabled,
    setMode,
    resetToAuto,
    setSnowfallEnabled,
  } = useGraphicsSettings()

  const autoLabel = GRAPHICS_MODE_CONFIGS[autoMode].label
  const deviceLabel = isMobile ? 'Thiết bị di động' : 'Máy tính'

  return (
    <div className="bm-gfx-body">
      <div className="bm-gfx-status">
        <span>
          Đang dùng: <strong>{GRAPHICS_MODE_CONFIGS[mode].label}</strong>
        </span>
        <span className={`bm-gfx-badge ${isAuto ? 'is-auto' : 'is-manual'}`}>
          {isAuto ? `Tự động (${deviceLabel})` : 'Thủ công'}
        </span>
      </div>

      <div className="bm-gfx-options" role="radiogroup" aria-label="Chế độ đồ họa 3D">
        {MODE_OPTIONS.map((optionId) => {
          const opt = GRAPHICS_MODE_CONFIGS[optionId]
          const selected = mode === optionId
          return (
            <button
              key={optionId}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`bm-gfx-option${selected ? ' is-active' : ''}`}
              onClick={() => {
                setMode(optionId)
                onSelectDone?.()
              }}
            >
              <div className="bm-gfx-option-head">
                <span className="bm-gfx-option-title">
                  {optionId === 'full' ? <SlidersOutlined /> : <ThunderboltOutlined />}
                  <span>{opt.label}</span>
                </span>
                {selected ? <CheckCircleFilled className="bm-gfx-option-check" /> : null}
              </div>
              <div className="bm-gfx-option-desc">{opt.description}</div>
            </button>
          )
        })}
      </div>

      <div className="bm-gfx-footer">
        <div className="bm-gfx-snow-row">
          <div>
            <div className="bm-gfx-snow-title">Hiệu ứng tuyết rơi</div>
            <div className="bm-gfx-snow-sub">Hoạt động độc lập ở cả 2 chế độ</div>
          </div>
          <Switch
            size="small"
            checked={snowfallEnabled}
            onChange={(checked) => setSnowfallEnabled(checked)}
            aria-label="Bật tắt hiệu ứng tuyết rơi"
          />
        </div>

        <button
          type="button"
          className="bm-gfx-reset-btn"
          disabled={isAuto}
          onClick={() => resetToAuto()}
        >
          <ReloadOutlined />
          <span>Khôi phục tự động ({autoLabel})</span>
        </button>
      </div>
    </div>
  )
}

export function GraphicsSettingsControl({
  variant = 'popover',
  compactTrigger = false,
}: {
  variant?: 'popover' | 'panel' | 'toggle'
  compactTrigger?: boolean
}) {
  const { mode, isAuto, setMode } = useGraphicsSettings()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  if (variant === 'panel') {
    return (
      <div className="bm-gfx-panel-wrap">
        <GraphicsSettingsBody />
      </div>
    )
  }

  if (variant === 'toggle') {
    const isHigh = mode === 'full'
    return (
      <button
        type="button"
        role="switch"
        aria-checked={isHigh}
        className={`bm-pill-toggle bm-pill-toggle--graphics${isHigh ? ' is-right' : ''}`}
        onClick={() => setMode(isHigh ? 'lightweight' : 'full')}
        aria-label={`Chế độ đồ họa: ${isHigh ? 'High Graphic (Full Experience)' : 'Low Graphic (Lightweight)'}`}
        title={`${isHigh ? 'High Graphic (Full Experience)' : 'Low Graphic (Lightweight)'}${isAuto ? ' · Tự động' : ''}`}
      >
        <span className="bm-pill-toggle-thumb" aria-hidden="true" />
        <span className={`bm-pill-toggle-slot bm-pill-toggle-text${!isHigh ? ' is-active' : ''}`}>
          LOW
        </span>
        <span className={`bm-pill-toggle-slot bm-pill-toggle-text${isHigh ? ' is-active' : ''}`}>
          HIGH
        </span>
      </button>
    )
  }

  return (
    <div ref={containerRef} className={`bm-gfx-control${compactTrigger ? ' is-compact' : ''}`}>
      <button
        type="button"
        className={`bm-gfx-trigger${compactTrigger ? ' is-compact' : ''}${open ? ' is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Cài đặt đồ họa: ${GRAPHICS_MODE_CONFIGS[mode].label}`}
        title={`Graphics Mode: ${GRAPHICS_MODE_CONFIGS[mode].label}${isAuto ? ' (Tự động)' : ''}`}
      >
        {mode === 'full' ? <SlidersOutlined /> : <ThunderboltOutlined />}
        {!compactTrigger ? (
          <span>{mode === 'full' ? 'Full Experience' : 'Lightweight'}</span>
        ) : null}
      </button>

      {open ? (
        <div className="bm-gfx-popover" role="dialog" aria-label="Cài đặt đồ họa">
          <div className="bm-gfx-popover-title">Cài đặt đồ họa 3D</div>
          <GraphicsSettingsBody />
        </div>
      ) : null}
    </div>
  )
}
