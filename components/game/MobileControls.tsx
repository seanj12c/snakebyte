'use client'

import type { Direction } from '@/types/game'

interface MobileControlsProps {
  onDirectionChange: (direction: Direction) => void
  visible: boolean
}

export default function MobileControls({ onDirectionChange, visible }: MobileControlsProps) {
  if (!visible) return null

  return (
    <div className="mobile-controls">
      <div className="dpad">
        <button
          className="dpad-btn dpad-up"
          onTouchStart={(e) => { e.preventDefault(); onDirectionChange('UP') }}
          onClick={() => onDirectionChange('UP')}
          aria-label="Move Up"
        >
          ▲
        </button>
        <div className="dpad-middle">
          <button
            className="dpad-btn dpad-left"
            onTouchStart={(e) => { e.preventDefault(); onDirectionChange('LEFT') }}
            onClick={() => onDirectionChange('LEFT')}
            aria-label="Move Left"
          >
            ◀
          </button>
          <div className="dpad-center" />
          <button
            className="dpad-btn dpad-right"
            onTouchStart={(e) => { e.preventDefault(); onDirectionChange('RIGHT') }}
            onClick={() => onDirectionChange('RIGHT')}
            aria-label="Move Right"
          >
            ▶
          </button>
        </div>
        <button
          className="dpad-btn dpad-down"
          onTouchStart={(e) => { e.preventDefault(); onDirectionChange('DOWN') }}
          onClick={() => onDirectionChange('DOWN')}
          aria-label="Move Down"
        >
          ▼
        </button>
      </div>
    </div>
  )
}
