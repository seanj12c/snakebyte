import { Direction, Position } from '@/types/game'

export const GRID_SIZES: Record<string, number> = {
  small: 15,
  medium: 20,
  large: 25,
  xlarge: 30,
}

export const TICK_RATES: Record<string, number> = {
  slow: 200,
  normal: 150,
  fast: 100,
}

export const PLAYER_COLORS = ['#22c55e', '#ef4444', '#3b82f6', '#f59e0b']
export const PLAYER_GLOW_COLORS = ['#4ade80', '#f87171', '#60a5fa', '#fbbf24']

export const FOOD_VALUE = { normal: 10, golden: 30, cursed: -5 }

export const POWER_UP_DURATION: Record<string, number> = {
  speed: 5,
  shield: 8,
  multiplier: 10,
  shrink: 0,
  slowOthers: 5,
  ghost: 4,
}

export const POWER_UP_ICONS: Record<string, string> = {
  speed: '⚡',
  shield: '🛡️',
  multiplier: '⭐',
  shrink: '✂️',
  slowOthers: '🌀',
  ghost: '👻',
}

export const POWER_UP_SPAWN_CHANCES: Record<string, number> = {
  speed: 0.15,
  shield: 0.10,
  multiplier: 0.12,
  shrink: 0.08,
  slowOthers: 0.05,
  ghost: 0.05,
}

export const DIRECTIONS: Record<Direction, Position> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
}

export const OPPOSITE_DIRECTIONS: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
}

export const SCORE_EVENTS = {
  EAT_NORMAL: 10,
  EAT_GOLDEN: 30,
  OPPONENT_DIES: 25,
  SURVIVAL_BONUS: 5,
  SURVIVAL_INTERVAL: 5,
}

export const CANVAS_SIZE = 600
export const MIN_FOOD_COUNT = 2
export const MAX_POWER_UPS = 2
export const POWER_UP_SPAWN_INTERVAL = 20
export const POWER_UP_LIFETIME = 15
export const GOLDEN_FOOD_INTERVAL = 10
export const GOLDEN_FOOD_LIFETIME = 5

export const STARTING_POSITIONS: Position[][] = [
  [{ x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
  [{ x: 16, y: 16 }, { x: 17, y: 16 }, { x: 18, y: 16 }],
  [{ x: 16, y: 3 }, { x: 17, y: 3 }, { x: 18, y: 3 }],
  [{ x: 3, y: 16 }, { x: 2, y: 16 }, { x: 1, y: 16 }],
]

export const STARTING_DIRECTIONS: Direction[] = ['RIGHT', 'LEFT', 'LEFT', 'RIGHT']
