'use client'

import { useEffect, useCallback } from 'react'
import type { Direction } from '@/types/game'
import { OPPOSITE_DIRECTIONS } from '@/lib/game/constants'

interface UseKeyboardOptions {
  onDirectionChange: (direction: Direction) => void
  currentDirection: Direction
  enabled: boolean
}

export function useKeyboard({ onDirectionChange, currentDirection, enabled }: UseKeyboardOptions) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return

      let newDirection: Direction | null = null

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          newDirection = 'UP'
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          newDirection = 'DOWN'
          break
        case 'ArrowLeft':
        case 'a':
        case 'A':
          newDirection = 'LEFT'
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          newDirection = 'RIGHT'
          break
      }

      if (newDirection && OPPOSITE_DIRECTIONS[currentDirection] !== newDirection) {
        e.preventDefault()
        onDirectionChange(newDirection)
      }
    },
    [onDirectionChange, currentDirection, enabled]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}
