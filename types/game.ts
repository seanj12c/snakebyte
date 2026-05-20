export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'

export type GameStatus = 'idle' | 'countdown' | 'playing' | 'paused' | 'finished'

export type FoodType = 'normal' | 'golden' | 'cursed'

export type PowerUpType = 'speed' | 'shield' | 'multiplier' | 'shrink' | 'slowOthers' | 'ghost'

export type PowerUpEffect = PowerUpType

export interface Position {
  x: number
  y: number
}

export interface Snake {
  id: string
  username: string
  color: string
  segments: Position[]
  direction: Direction
  nextDirection: Direction
  isAlive: boolean
  score: number
  foodEaten: number
  activeEffect: PowerUpEffect | null
  effectExpiresAt: number | null
  survivalTime: number
  shieldHits: number
  equippedSkin?: string
}

export interface FoodItem {
  position: Position
  value: number
  type: FoodType
  spawnedAt: number
}

export interface PowerUpItem {
  position: Position
  type: PowerUpType
  spawnedAt: number
  icon: string
}

export interface GameState {
  status: GameStatus
  tick: number
  gridSize: number
  snakes: Snake[]
  food: FoodItem[]
  powerUps: PowerUpItem[]
  winner: Snake | null
  countdown: number
  scorePopups: ScorePopup[]
}

export interface ScorePopup {
  id: string
  position: Position
  text: string
  color: string
  createdAt: number
}

export interface GameConfig {
  gridSize: number
  tickRate: number
  maxPlayers: number
  gameSpeed: 'slow' | 'normal' | 'fast'
}

export type GridCell = 'empty' | 'snake' | 'food' | 'powerup'
