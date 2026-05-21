'use client'

import { useRef, useEffect, useCallback, useMemo } from 'react'
import type { GameState } from '@/types/game'
import { CANVAS_SIZE, POWER_UP_ICONS } from '@/lib/game/constants'

interface GameCanvasProps {
  gameState: GameState | null
  canvasSize?: number
}

function buildGridLayer(gridSize: number, canvasSize: number): HTMLCanvasElement {
  const layer = document.createElement('canvas')
  layer.width = canvasSize
  layer.height = canvasSize
  const ctx = layer.getContext('2d')
  if (!ctx) return layer

  const cellSize = canvasSize / gridSize
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, canvasSize, canvasSize)
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)'
  ctx.lineWidth = 0.5
  for (let i = 0; i <= gridSize; i++) {
    ctx.beginPath()
    ctx.moveTo(i * cellSize, 0)
    ctx.lineTo(i * cellSize, canvasSize)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i * cellSize)
    ctx.lineTo(canvasSize, i * cellSize)
    ctx.stroke()
  }
  return layer
}

const ANIMATED_SKINS = new Set(['slime_goo', 'cosmic_dragon'])

export default function GameCanvas({ gameState, canvasSize = CANVAS_SIZE }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number>(0)
  const gridLayerRef = useRef<{ gridSize: number; layer: HTMLCanvasElement } | null>(null)

  const needsContinuousAnimation = useMemo(() => {
    if (!gameState) return false
    if (gameState.status === 'countdown') return true
    if (gameState.food.some((f) => f.type === 'golden')) return true
    if (gameState.powerUps.length > 0) return true
    return gameState.snakes.some((s) => s.equippedSkin && ANIMATED_SKINS.has(s.equippedSkin))
  }, [gameState])

  useEffect(() => {
    if (!gameState) return
    if (gridLayerRef.current?.gridSize === gameState.gridSize) return
    gridLayerRef.current = {
      gridSize: gameState.gridSize,
      layer: buildGridLayer(gameState.gridSize, canvasSize),
    }
  }, [gameState?.gridSize, canvasSize])

  const drawGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !gameState) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const cellSize = canvasSize / gameState.gridSize

    // 1–2. Cached background + grid
    const cached =
      gridLayerRef.current?.gridSize === gameState.gridSize
        ? gridLayerRef.current.layer
        : buildGridLayer(gameState.gridSize, canvasSize)
    ctx.drawImage(cached, 0, 0)

    // 3. Food
    gameState.food.forEach((food) => {
      const x = food.position.x * cellSize
      const y = food.position.y * cellSize
      const padding = cellSize * 0.15

      if (food.type === 'golden') {
        // Pulsating golden glow
        const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7
        ctx.shadowColor = '#fbbf24'
        ctx.shadowBlur = 12 * pulse
        ctx.fillStyle = '#fbbf24'
        ctx.beginPath()
        // Star shape
        const cx = x + cellSize / 2
        const cy = y + cellSize / 2
        const r = (cellSize - padding * 2) / 2
        for (let i = 0; i < 5; i++) {
          const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2
          const method = i === 0 ? 'moveTo' : 'lineTo'
          ctx[method](cx + r * Math.cos(angle), cy + r * Math.sin(angle))
        }
        ctx.closePath()
        ctx.fill()
        ctx.shadowBlur = 0
      } else {
        ctx.shadowColor = '#ef4444'
        ctx.shadowBlur = 6
        ctx.fillStyle = '#ef4444'
        ctx.beginPath()
        ctx.arc(
          x + cellSize / 2,
          y + cellSize / 2,
          (cellSize - padding * 2) / 2,
          0,
          Math.PI * 2
        )
        ctx.fill()
        ctx.shadowBlur = 0
      }
    })

    // 4. Power-ups
    gameState.powerUps.forEach((pu) => {
      const x = pu.position.x * cellSize
      const y = pu.position.y * cellSize
      const pulse = Math.sin(Date.now() / 300) * 0.2 + 0.8

      ctx.shadowColor = '#c084fc'
      ctx.shadowBlur = 10 * pulse
      ctx.fillStyle = `rgba(192, 132, 252, ${0.3 * pulse})`
      ctx.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4)
      ctx.shadowBlur = 0

      // Draw icon
      ctx.font = `${cellSize * 0.6}px serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(pu.icon, x + cellSize / 2, y + cellSize / 2)
    })

    const getSkinStyle = (equippedSkin?: string) => {
      if (equippedSkin === 'pixel_worm') return 'pixel'
      if (equippedSkin === 'slime_goo') return 'slime'
      if (equippedSkin === 'robo_snake' || equippedSkin === 'cyber_serpent') return 'mechanical'
      if (equippedSkin === 'cosmic_dragon') return 'cosmic'
      return 'default'
    }

    // 5. Snakes
    gameState.snakes.forEach((snake) => {
      const alpha = snake.isAlive ? 1 : 0.3
      const color = snake.isAlive ? snake.color : '#64748b'
      const skinStyle = getSkinStyle(snake.equippedSkin)

      // Body segments
      snake.segments.forEach((seg, idx) => {
        const x = seg.x * cellSize
        const y = seg.y * cellSize
        const padding = idx === 0 ? 1 : 2

        if (idx === 0) {
          // Head with glow
          ctx.shadowColor = color
          ctx.shadowBlur = snake.isAlive ? 8 : 0
        }

        ctx.globalAlpha = alpha

        if (skinStyle === 'pixel') {
          // Pixel arcade: sharp squares with a darker border
          ctx.fillStyle = color
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2)
          ctx.strokeStyle = '#1e293b'
          ctx.lineWidth = 1.5
          ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2)
        } else if (skinStyle === 'slime') {
          // Slime: wobbly translucent blobs
          const wobbleX = Math.sin(Date.now() / 150 + idx * 0.6) * (cellSize * 0.08)
          const wobbleY = Math.cos(Date.now() / 150 + idx * 0.6) * (cellSize * 0.08)
          ctx.globalAlpha = alpha * 0.65
          ctx.fillStyle = color
          ctx.shadowColor = color
          ctx.shadowBlur = 6
          
          ctx.beginPath()
          ctx.arc(
            x + cellSize / 2 + wobbleX,
            y + cellSize / 2 + wobbleY,
            (cellSize - 2) / 2,
            0,
            Math.PI * 2
          )
          ctx.fill()
        } else if (skinStyle === 'mechanical') {
          // Hexagonal mecha link
          ctx.fillStyle = color
          ctx.shadowColor = color
          ctx.shadowBlur = idx === 0 ? 10 : 2
          
          const cx = x + cellSize / 2
          const cy = y + cellSize / 2
          const r = (cellSize - 3) / 2
          
          ctx.beginPath()
          for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI) / 3
            ctx[i === 0 ? 'moveTo' : 'lineTo'](
              cx + r * Math.cos(angle),
              cy + r * Math.sin(angle)
            )
          }
          ctx.closePath()
          ctx.fill()
          
          // Draw metallic inner core
          ctx.fillStyle = '#1e293b'
          ctx.beginPath()
          ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2)
          ctx.fill()
        } else if (skinStyle === 'cosmic') {
          // Celestial cosmic: dark core with golden stellar aura
          ctx.shadowColor = '#fbbf24'
          ctx.shadowBlur = 10
          ctx.fillStyle = '#0f172a'
          ctx.strokeStyle = '#fbbf24'
          ctx.lineWidth = 1.5
          
          const cx = x + cellSize / 2
          const cy = y + cellSize / 2
          const r = (cellSize - 2) / 2
          
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          
          // Tiny sparkles inside
          ctx.fillStyle = '#ffffff'
          const starSeed = Math.sin(idx + Date.now() / 400)
          if (starSeed > 0) {
            ctx.fillRect(cx - 1, cy - 1, 2, 2)
          }
        } else {
          // Default: Rounded rectangles
          ctx.fillStyle = color
          const radius = cellSize * 0.25
          const sx = x + padding
          const sy = y + padding
          const sw = cellSize - padding * 2
          const sh = cellSize - padding * 2

          ctx.beginPath()
          ctx.moveTo(sx + radius, sy)
          ctx.lineTo(sx + sw - radius, sy)
          ctx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + radius)
          ctx.lineTo(sx + sw, sy + sh - radius)
          ctx.quadraticCurveTo(sx + sw, sy + sh, sx + sw - radius, sy + sh)
          ctx.lineTo(sx + radius, sy + sh)
          ctx.quadraticCurveTo(sx, sy + sh, sx, sy + sh - radius)
          ctx.lineTo(sx, sy + radius)
          ctx.quadraticCurveTo(sx, sy, sx + radius, sy)
          ctx.closePath()
          ctx.fill()
        }

        ctx.shadowBlur = 0

        // Eyes on head
        if (idx === 0 && snake.isAlive) {
          const eyeRadius = cellSize * 0.1
          const eyeOffset = cellSize * 0.2
          let ex1 = 0, ey1 = 0, ex2 = 0, ey2 = 0

          switch (snake.direction) {
            case 'RIGHT':
              ex1 = x + cellSize * 0.65; ey1 = y + cellSize * 0.3
              ex2 = x + cellSize * 0.65; ey2 = y + cellSize * 0.7
              break
            case 'LEFT':
              ex1 = x + cellSize * 0.35; ey1 = y + cellSize * 0.3
              ex2 = x + cellSize * 0.35; ey2 = y + cellSize * 0.7
              break
            case 'UP':
              ex1 = x + cellSize * 0.3; ey1 = y + cellSize * 0.35
              ex2 = x + cellSize * 0.7; ey2 = y + cellSize * 0.35
              break
            case 'DOWN':
              ex1 = x + cellSize * 0.3; ey1 = y + cellSize * 0.65
              ex2 = x + cellSize * 0.7; ey2 = y + cellSize * 0.65
              break
          }

          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(ex1, ey1, eyeRadius, 0, Math.PI * 2)
          ctx.fill()
          ctx.beginPath()
          ctx.arc(ex2, ey2, eyeRadius, 0, Math.PI * 2)
          ctx.fill()

          // Pupils
          ctx.fillStyle = '#0f172a'
          ctx.beginPath()
          ctx.arc(ex1, ey1, eyeRadius * 0.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.beginPath()
          ctx.arc(ex2, ey2, eyeRadius * 0.5, 0, Math.PI * 2)
          ctx.fill()
        }

        // Active effect indicator on head
        if (idx === 0 && snake.activeEffect) {
          const icon = POWER_UP_ICONS[snake.activeEffect]
          ctx.font = `${cellSize * 0.4}px serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.globalAlpha = 1
          ctx.fillText(icon, x + cellSize / 2, y - cellSize * 0.2)
        }
      })

      ctx.globalAlpha = 1
    })

    // 6. Score popups
    gameState.scorePopups.forEach((popup) => {
      const age = gameState.tick - popup.createdAt
      const progress = Math.min(age / 8, 1)
      const alpha = 1 - progress
      const yOffset = progress * cellSize * 2

      ctx.globalAlpha = alpha
      ctx.fillStyle = popup.color
      ctx.font = `bold ${cellSize * 0.6}px 'Inter', sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(
        popup.text,
        popup.position.x * cellSize + cellSize / 2,
        popup.position.y * cellSize - yOffset
      )
      ctx.globalAlpha = 1
    })

    // 7. Countdown overlay
    if (gameState.status === 'countdown' && gameState.countdown > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
      ctx.fillRect(0, 0, canvasSize, canvasSize)

      const scale = 1 + Math.sin(Date.now() / 200) * 0.05
      ctx.save()
      ctx.translate(canvasSize / 2, canvasSize / 2)
      ctx.scale(scale, scale)

      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${canvasSize * 0.2}px 'Inter', sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(gameState.countdown.toString(), 0, 0)

      ctx.restore()
    }

    if (gameState.status === 'countdown' && gameState.countdown === 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
      ctx.fillRect(0, 0, canvasSize, canvasSize)

      ctx.fillStyle = '#4ade80'
      ctx.font = `bold ${canvasSize * 0.12}px 'Inter', sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('GO!', canvasSize / 2, canvasSize / 2)
    }
  }, [gameState, canvasSize])

  // Redraw when game state advances (snake ticks) — not 60fps
  useEffect(() => {
    drawGame()
  }, [drawGame, gameState?.tick, gameState?.status, gameState?.countdown])

  // Smooth animations only when needed (countdown, golden food, skins, power-ups)
  useEffect(() => {
    if (!needsContinuousAnimation) return
    const render = () => {
      drawGame()
      animFrameRef.current = requestAnimationFrame(render)
    }
    animFrameRef.current = requestAnimationFrame(render)
    return () => cancelAnimationFrame(animFrameRef.current)
  }, [needsContinuousAnimation, drawGame])

  return (
    <canvas
      ref={canvasRef}
      width={canvasSize}
      height={canvasSize}
      className="game-canvas"
      style={{
        width: '100%',
        maxWidth: `${canvasSize}px`,
        aspectRatio: '1',
        borderRadius: '12px',
        border: '2px solid rgba(99, 102, 241, 0.3)',
        boxShadow: '0 0 30px rgba(99, 102, 241, 0.15)',
      }}
    />
  )
}
