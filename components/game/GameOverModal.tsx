'use client'

import { useEffect, useRef } from 'react'
import type { GameState } from '@/types/game'
import { formatTime } from '@/lib/utils/formatScore'

interface GameOverModalProps {
  gameState: GameState
  onPlayAgain: () => void
  onBackToDashboard: () => void
}

export default function GameOverModal({ gameState, onPlayAgain, onBackToDashboard }: GameOverModalProps) {
  const confettiRef = useRef(false)

  useEffect(() => {
    if (!confettiRef.current && gameState.winner) {
      confettiRef.current = true
      import('canvas-confetti').then((mod) => {
        const confetti = mod.default
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.4 },
          colors: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#c084fc'],
        })
      })
    }
  }, [gameState.winner])

  const rankedSnakes = [...gameState.snakes].sort((a, b) => b.score - a.score)

  return (
    <div className="game-over-overlay">
      <div className="game-over-modal">
        <div className="game-over-header">
          <span className="trophy">🏆</span>
          <h2>Game Over!</h2>
          {gameState.winner && (
            <p className="winner-name" style={{ color: gameState.winner.color }}>
              {gameState.winner.username} wins!
            </p>
          )}
        </div>

        <div className="game-over-table">
          <div className="score-header-row">
            <span>Rank</span>
            <span>Player</span>
            <span>Score</span>
            <span>Food</span>
          </div>
          {rankedSnakes.map((snake, idx) => (
            <div
              key={snake.id}
              className={`score-row ${snake.id === gameState.winner?.id ? 'winner' : ''}`}
            >
              <span className="rank">
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
              </span>
              <span className="player-name" style={{ color: snake.color }}>
                {snake.username}
              </span>
              <span className="player-score">{snake.score}</span>
              <span className="player-food">{snake.foodEaten}</span>
            </div>
          ))}
        </div>

        <div className="game-over-actions">
          <button onClick={onPlayAgain} className="btn btn-primary">
            Play Again
          </button>
          <button onClick={onBackToDashboard} className="btn btn-secondary">
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  )
}
