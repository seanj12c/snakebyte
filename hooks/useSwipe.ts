'use client'

import { useEffect, useCallback, useRef } from 'react'
import type { Direction } from '@/types/game'

const MIN_SWIPE_DISTANCE = 30

interface UseSwipeOptions {
  onDirectionChange: (direction: Direction) => void
  enabled: boolean
  elementRef: React.RefObject<HTMLElement | null>
}

export function useSwipe({ onDirectionChange, enabled, elementRef }: UseSwipeOptions) {
  const touchStartRef = useRef({ x: 0, y: 0 })

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (!enabled) return
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      }
    },
    [enabled]
  )

  const handleTouchEnd = useCallback(
    (e: TouchEvent) => {
      if (!enabled) return

      const dx = e.changedTouches[0].clientX - touchStartRef.current.x
      const dy = e.changedTouches[0].clientY - touchStartRef.current.y

      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > MIN_SWIPE_DISTANCE) {
        onDirectionChange(dx > 0 ? 'RIGHT' : 'LEFT')
      } else if (Math.abs(dy) > MIN_SWIPE_DISTANCE) {
        onDirectionChange(dy > 0 ? 'DOWN' : 'UP')
      }
    },
    [enabled, onDirectionChange]
  )

  useEffect(() => {
    const el = elementRef.current
    if (!el) return

    el.addEventListener('touchstart', handleTouchStart, { passive: true })
    el.addEventListener('touchend', handleTouchEnd, { passive: true })

    return () => {
      el.removeEventListener('touchstart', handleTouchStart)
      el.removeEventListener('touchend', handleTouchEnd)
    }
  }, [elementRef, handleTouchStart, handleTouchEnd])
}
