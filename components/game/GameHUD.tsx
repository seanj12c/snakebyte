'use client'

import type { Snake } from '@/types/game'
import { POWER_UP_ICONS } from '@/lib/game/constants'

interface GameHUDProps {
  snakes: Snake[]
  tick: number
}

export default function GameHUD({ snakes, tick }: GameHUDProps) {
  return (
    <div className="game-hud">
      {snakes.map((snake) => (
        <div
          key={snake.id}
          className={`hud-player ${!snake.isAlive ? 'dead' : ''}`}
        >
          <div
            className="hud-color"
            style={{ backgroundColor: snake.isAlive ? snake.color : '#64748b' }}
          />
          <span className="hud-name">{snake.username}</span>
          <span className="hud-score">{snake.score}</span>
          {snake.activeEffect && (
            <span className="hud-effect">{POWER_UP_ICONS[snake.activeEffect]}</span>
          )}
          {!snake.isAlive && <span className="hud-dead">💀</span>}
        </div>
      ))}
    </div>
  )
}
