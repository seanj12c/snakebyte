'use client'

import { useState, useCallback, useRef, useEffect, startTransition } from 'react'
import type { GameState, Direction } from '@/types/game'
import { gameTick, createInitialGameState } from '@/lib/game/engine'
import { TICK_RATES } from '@/lib/game/constants'

interface UseGameOptions {
  isHost: boolean
  userId: string
  players: { id: string; username: string; slot: number; equippedSkin?: string }[]
  gridSize: number
  gameSpeed: 'slow' | 'normal' | 'fast'
  onStateUpdate?: (state: GameState) => void
  onGameEnd?: (state: GameState) => void
}

export function useGame({
  isHost,
  userId,
  players,
  gridSize,
  gameSpeed,
  onStateUpdate,
  onGameEnd,
}: UseGameOptions) {
  const [gameState, setGameState] = useState<GameState | null>(null)
  const gameStateRef = useRef<GameState | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastPowerUpSpawnRef = useRef(0)
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const initGame = useCallback(() => {
    const state = createInitialGameState(players, gridSize)
    gameStateRef.current = state
    setGameState(state)
    return state
  }, [players, gridSize])

  const startCountdown = useCallback(() => {
    const state = initGame()
    if (!state) return

    let count = 3
    countdownIntervalRef.current = setInterval(() => {
      count--
      if (gameStateRef.current) {
        const updated = { ...gameStateRef.current, countdown: count }
        gameStateRef.current = updated
        setGameState(updated)
        onStateUpdate?.(updated)
      }

      if (count <= 0) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current)
        }
        // Start the game
        if (gameStateRef.current) {
          const playing = { ...gameStateRef.current, status: 'playing' as const, countdown: 0 }
          gameStateRef.current = playing
          setGameState(playing)
          onStateUpdate?.(playing)
          startGameLoop()
        }
      }
    }, 1000)
  }, [initGame, onStateUpdate])

  const startGameLoop = useCallback(() => {
    if (!isHost) return

    const tickRate = TICK_RATES[gameSpeed]

    intervalRef.current = setInterval(() => {
      if (!gameStateRef.current || gameStateRef.current.status !== 'playing') return

      const result = gameTick(gameStateRef.current, lastPowerUpSpawnRef.current)
      lastPowerUpSpawnRef.current = result.lastPowerUpSpawn
      gameStateRef.current = result.state
      startTransition(() => setGameState(result.state))
      onStateUpdate?.(result.state)

      if (result.state.status === 'finished') {
        stopGame()
        onGameEnd?.(result.state)
      }
    }, tickRate)
  }, [isHost, gameSpeed, onStateUpdate, onGameEnd])

  const stopGame = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }, [])

  const changeDirection = useCallback(
    (direction: Direction) => {
      if (!gameStateRef.current) return

      const updatedSnakes = gameStateRef.current.snakes.map((snake) => {
        if (snake.id === userId && snake.isAlive) {
          return { ...snake, nextDirection: direction }
        }
        return snake
      })

      gameStateRef.current = { ...gameStateRef.current, snakes: updatedSnakes }
      setGameState(gameStateRef.current)
    },
    [userId]
  )

  const applyRemoteDirection = useCallback(
    (playerId: string, direction: Direction) => {
      if (!gameStateRef.current) return

      const updatedSnakes = gameStateRef.current.snakes.map((snake) => {
        if (snake.id === playerId && snake.isAlive) {
          return { ...snake, nextDirection: direction }
        }
        return snake
      })

      gameStateRef.current = { ...gameStateRef.current, snakes: updatedSnakes }
    },
    []
  )

  const receiveState = useCallback((state: GameState) => {
    gameStateRef.current = state
    setGameState(state)
  }, [])

  useEffect(() => {
    return () => stopGame()
  }, [stopGame])

  const mySnake = gameState?.snakes.find((s) => s.id === userId)

  return {
    gameState,
    mySnake,
    initGame,
    startCountdown,
    startGameLoop,
    stopGame,
    changeDirection,
    applyRemoteDirection,
    receiveState,
  }
}
