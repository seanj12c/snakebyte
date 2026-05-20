import {
  type Snake,
  type Position,
  type Direction,
  type FoodItem,
  type PowerUpItem,
  type GameState,
  type PowerUpType,
  type ScorePopup,
} from '@/types/game'
import {
  DIRECTIONS,
  OPPOSITE_DIRECTIONS,
  FOOD_VALUE,
  SCORE_EVENTS,
  MIN_FOOD_COUNT,
  MAX_POWER_UPS,
  POWER_UP_SPAWN_INTERVAL,
  POWER_UP_LIFETIME,
  GOLDEN_FOOD_INTERVAL,
  GOLDEN_FOOD_LIFETIME,
  POWER_UP_ICONS,
  POWER_UP_DURATION,
  POWER_UP_SPAWN_CHANCES,
  STARTING_POSITIONS,
  STARTING_DIRECTIONS,
  PLAYER_COLORS,
} from './constants'

// ── Snake Movement ──────────────────────────────────────────

export function getNextPosition(head: Position, direction: Direction): Position {
  const delta = DIRECTIONS[direction]
  return { x: head.x + delta.x, y: head.y + delta.y }
}

export function isOppositeDirection(current: Direction, next: Direction): boolean {
  return OPPOSITE_DIRECTIONS[current] === next
}

export function moveSnake(snake: Snake, ateFood: boolean): Snake {
  if (!snake.isAlive) return snake

  // Apply buffered direction
  if (!isOppositeDirection(snake.direction, snake.nextDirection)) {
    snake.direction = snake.nextDirection
  }

  const newHead = getNextPosition(snake.segments[0], snake.direction)
  const newSegments = [newHead, ...snake.segments]

  if (!ateFood) {
    newSegments.pop()
  }

  return { ...snake, segments: newSegments }
}

// ── Collision Detection ─────────────────────────────────────

export function checkWallCollision(position: Position, gridSize: number): boolean {
  return (
    position.x < 0 ||
    position.x >= gridSize ||
    position.y < 0 ||
    position.y >= gridSize
  )
}

export function checkSelfCollision(snake: Snake): boolean {
  const head = snake.segments[0]
  return snake.segments.slice(1).some((seg) => seg.x === head.x && seg.y === head.y)
}

export function checkSnakeCollision(head: Position, otherSnake: Snake): boolean {
  if (!otherSnake.isAlive) return false
  return otherSnake.segments.some((seg) => seg.x === head.x && seg.y === head.y)
}

export function checkHeadToHeadCollision(snake1: Snake, snake2: Snake): boolean {
  if (!snake1.isAlive || !snake2.isAlive) return false
  const h1 = snake1.segments[0]
  const h2 = snake2.segments[0]
  return h1.x === h2.x && h1.y === h2.y
}

// ── Food ────────────────────────────────────────────────────

export function checkFoodCollision(head: Position, food: FoodItem): boolean {
  return head.x === food.position.x && head.y === food.position.y
}

export function getEmptyCell(
  gridSize: number,
  snakes: Snake[],
  food: FoodItem[],
  powerUps: PowerUpItem[]
): Position | null {
  const occupied = new Set<string>()

  snakes.forEach((s) => {
    if (s.isAlive) {
      s.segments.forEach((seg) => occupied.add(`${seg.x},${seg.y}`))
    }
  })
  food.forEach((f) => occupied.add(`${f.position.x},${f.position.y}`))
  powerUps.forEach((p) => occupied.add(`${p.position.x},${p.position.y}`))

  const emptyCells: Position[] = []
  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      if (!occupied.has(`${x},${y}`)) {
        emptyCells.push({ x, y })
      }
    }
  }

  if (emptyCells.length === 0) return null
  return emptyCells[Math.floor(Math.random() * emptyCells.length)]
}

export function spawnFood(state: GameState): FoodItem[] {
  const aliveCount = state.snakes.filter((s) => s.isAlive).length
  const minFood = MIN_FOOD_COUNT + Math.max(0, aliveCount - 2)
  const newFood = [...state.food]

  // Remove expired golden food
  const filtered = newFood.filter((f) => {
    if (f.type === 'golden' && state.tick - f.spawnedAt > GOLDEN_FOOD_LIFETIME) {
      return false
    }
    return true
  })

  // Spawn normal food if below minimum
  while (filtered.length < minFood) {
    const pos = getEmptyCell(state.gridSize, state.snakes, filtered, state.powerUps)
    if (!pos) break
    filtered.push({
      position: pos,
      value: FOOD_VALUE.normal,
      type: 'normal',
      spawnedAt: state.tick,
    })
  }

  // Spawn golden food periodically
  const hasGolden = filtered.some((f) => f.type === 'golden')
  if (!hasGolden && state.tick > 0 && state.tick % GOLDEN_FOOD_INTERVAL === 0) {
    const pos = getEmptyCell(state.gridSize, state.snakes, filtered, state.powerUps)
    if (pos) {
      filtered.push({
        position: pos,
        value: FOOD_VALUE.golden,
        type: 'golden',
        spawnedAt: state.tick,
      })
    }
  }

  return filtered
}

// ── Power-Ups ───────────────────────────────────────────────

export function spawnPowerUps(state: GameState, lastSpawnTick: number): PowerUpItem[] {
  const newPowerUps = state.powerUps.filter(
    (p) => state.tick - p.spawnedAt <= POWER_UP_LIFETIME
  )

  if (
    newPowerUps.length < MAX_POWER_UPS &&
    state.tick - lastSpawnTick >= POWER_UP_SPAWN_INTERVAL
  ) {
    // Roll for spawn
    const roll = Math.random()
    let cumulative = 0
    let selectedType: PowerUpType | null = null

    for (const [type, chance] of Object.entries(POWER_UP_SPAWN_CHANCES)) {
      cumulative += chance
      if (roll <= cumulative) {
        selectedType = type as PowerUpType
        break
      }
    }

    if (selectedType) {
      const pos = getEmptyCell(state.gridSize, state.snakes, state.food, newPowerUps)
      if (pos) {
        newPowerUps.push({
          position: pos,
          type: selectedType,
          spawnedAt: state.tick,
          icon: POWER_UP_ICONS[selectedType],
        })
      }
    }
  }

  return newPowerUps
}

export function applyPowerUp(snake: Snake, type: PowerUpType, tick: number): Snake {
  const duration = POWER_UP_DURATION[type]

  if (type === 'shrink') {
    // Instant effect: remove up to 3 tail segments
    const minLength = 2
    const removeCount = Math.min(3, snake.segments.length - minLength)
    return {
      ...snake,
      segments: snake.segments.slice(0, snake.segments.length - removeCount),
    }
  }

  return {
    ...snake,
    activeEffect: type,
    effectExpiresAt: tick + duration,
  }
}

export function tickEffects(snake: Snake, tick: number): Snake {
  if (snake.effectExpiresAt !== null && tick >= snake.effectExpiresAt) {
    return { ...snake, activeEffect: null, effectExpiresAt: null }
  }
  return snake
}

// ── Score ────────────────────────────────────────────────────

export function calculateFoodScore(snake: Snake, food: FoodItem): number {
  const base = food.value
  const multiplier = snake.activeEffect === 'multiplier' ? 2 : 1
  return base * multiplier
}

// ── Game Initialization ─────────────────────────────────────

export function createInitialSnake(
  id: string,
  username: string,
  slot: number,
  gridSize: number,
  equippedSkin?: string
): Snake {
  const scale = gridSize / 20
  const basePositions = STARTING_POSITIONS[(slot - 1) % 4]
  const segments = basePositions.map((p) => ({
    x: Math.round(p.x * scale),
    y: Math.round(p.y * scale),
  }))

  return {
    id,
    username,
    color: PLAYER_COLORS[(slot - 1) % 4],
    segments,
    direction: STARTING_DIRECTIONS[(slot - 1) % 4],
    nextDirection: STARTING_DIRECTIONS[(slot - 1) % 4],
    isAlive: true,
    score: 0,
    foodEaten: 0,
    activeEffect: null,
    effectExpiresAt: null,
    survivalTime: 0,
    shieldHits: 0,
    equippedSkin,
  }
}

export function createInitialGameState(
  players: { id: string; username: string; slot: number; equippedSkin?: string }[],
  gridSize: number
): GameState {
  const snakes = players.map((p) =>
    createInitialSnake(p.id, p.username, p.slot, gridSize, p.equippedSkin)
  )

  const state: GameState = {
    status: 'countdown',
    tick: 0,
    gridSize,
    snakes,
    food: [],
    powerUps: [],
    winner: null,
    countdown: 3,
    scorePopups: [],
  }

  // Spawn initial food
  state.food = spawnFood(state)

  return state
}

// ── Main Game Tick ───────────────────────────────────────────

export function gameTick(state: GameState, lastPowerUpSpawn: number): {
  state: GameState
  lastPowerUpSpawn: number
  newPopups: ScorePopup[]
} {
  if (state.status !== 'playing') return { state, lastPowerUpSpawn, newPopups: [] }

  const newTick = state.tick + 1
  const newPopups: ScorePopup[] = []
  let updatedSnakes = [...state.snakes]
  let updatedFood = [...state.food]
  let updatedPowerUps = [...state.powerUps]
  let newLastPowerUpSpawn = lastPowerUpSpawn

  // 1. Move snakes & track which ones ate
  const ateFood: boolean[] = new Array(updatedSnakes.length).fill(false)

  // Check food collisions BEFORE moving to know if we should grow
  updatedSnakes = updatedSnakes.map((snake, i) => {
    if (!snake.isAlive) return snake

    // Apply buffered direction
    let dir = snake.nextDirection
    if (isOppositeDirection(snake.direction, dir)) {
      dir = snake.direction
    }

    const nextHead = getNextPosition(snake.segments[0], dir)

    // Check if will eat food
    const foodIdx = updatedFood.findIndex((f) => checkFoodCollision(nextHead, f))
    if (foodIdx >= 0) {
      ateFood[i] = true
    }

    // Move snake
    const newSegments = [nextHead, ...snake.segments]
    if (!ateFood[i]) {
      newSegments.pop()
    }

    return { ...snake, segments: newSegments, direction: dir }
  })

  // 2. Check collisions
  updatedSnakes = updatedSnakes.map((snake, i) => {
    if (!snake.isAlive) return snake
    const head = snake.segments[0]

    // Wall collision
    if (checkWallCollision(head, state.gridSize)) {
      if (snake.activeEffect === 'shield') {
        // Shield absorbs one hit — bounce back
        return { ...snake, activeEffect: null, effectExpiresAt: null, shieldHits: snake.shieldHits + 1 }
      }
      return { ...snake, isAlive: false }
    }

    // Self collision
    if (checkSelfCollision(snake)) {
      if (snake.activeEffect === 'shield') {
        return { ...snake, activeEffect: null, effectExpiresAt: null }
      }
      return { ...snake, isAlive: false }
    }

    // Other snake collision
    for (let j = 0; j < updatedSnakes.length; j++) {
      if (i === j) continue
      const other = updatedSnakes[j]
      if (!other.isAlive) continue

      // Ghost passes through other snakes
      if (snake.activeEffect === 'ghost') continue

      // Check collision with body (skip head for head-to-head)
      if (other.segments.slice(1).some((seg) => seg.x === head.x && seg.y === head.y)) {
        if (snake.activeEffect === 'shield') {
          return { ...snake, activeEffect: null, effectExpiresAt: null }
        }
        return { ...snake, isAlive: false }
      }
    }

    return snake
  })

  // Head-to-head collisions
  for (let i = 0; i < updatedSnakes.length; i++) {
    for (let j = i + 1; j < updatedSnakes.length; j++) {
      if (updatedSnakes[i].isAlive && updatedSnakes[j].isAlive) {
        if (checkHeadToHeadCollision(updatedSnakes[i], updatedSnakes[j])) {
          updatedSnakes[i] = { ...updatedSnakes[i], isAlive: false }
          updatedSnakes[j] = { ...updatedSnakes[j], isAlive: false }
        }
      }
    }
  }

  // 3. Process food eating
  updatedSnakes = updatedSnakes.map((snake) => {
    if (!snake.isAlive) return snake
    const head = snake.segments[0]

    const foodIdx = updatedFood.findIndex((f) => checkFoodCollision(head, f))
    if (foodIdx >= 0) {
      const food = updatedFood[foodIdx]
      const scoreGain = calculateFoodScore(snake, food)

      newPopups.push({
        id: `${newTick}-${snake.id}-food`,
        position: head,
        text: `+${scoreGain}`,
        color: food.type === 'golden' ? '#fbbf24' : '#4ade80',
        createdAt: newTick,
      })

      updatedFood = updatedFood.filter((_, idx) => idx !== foodIdx)

      return {
        ...snake,
        score: snake.score + scoreGain,
        foodEaten: snake.foodEaten + 1,
      }
    }
    return snake
  })

  // 4. Check power-up pickup
  updatedSnakes = updatedSnakes.map((snake) => {
    if (!snake.isAlive) return snake
    const head = snake.segments[0]

    const puIdx = updatedPowerUps.findIndex(
      (p) => p.position.x === head.x && p.position.y === head.y
    )
    if (puIdx >= 0) {
      const pu = updatedPowerUps[puIdx]
      updatedPowerUps = updatedPowerUps.filter((_, idx) => idx !== puIdx)

      newPopups.push({
        id: `${newTick}-${snake.id}-pu`,
        position: head,
        text: pu.icon,
        color: '#c084fc',
        createdAt: newTick,
      })

      return applyPowerUp(snake, pu.type, newTick)
    }
    return snake
  })

  // 5. Award survival bonus & opponent death points
  const justDied = updatedSnakes.filter(
    (s) => !s.isAlive && state.snakes.find((os) => os.id === s.id)?.isAlive
  )

  if (justDied.length > 0) {
    updatedSnakes = updatedSnakes.map((snake) => {
      if (!snake.isAlive) return snake
      return {
        ...snake,
        score: snake.score + SCORE_EVENTS.OPPONENT_DIES * justDied.length,
      }
    })
  }

  // Survival bonus
  if (newTick % SCORE_EVENTS.SURVIVAL_INTERVAL === 0) {
    updatedSnakes = updatedSnakes.map((snake) => {
      if (!snake.isAlive) return snake
      return {
        ...snake,
        score: snake.score + SCORE_EVENTS.SURVIVAL_BONUS,
        survivalTime: snake.survivalTime + 1,
      }
    })
  }

  // 6. Tick power-up effects
  updatedSnakes = updatedSnakes.map((s) => tickEffects(s, newTick))

  // 7. Spawn food
  const tempState: GameState = {
    ...state,
    tick: newTick,
    snakes: updatedSnakes,
    food: updatedFood,
    powerUps: updatedPowerUps,
  }
  updatedFood = spawnFood(tempState)

  // 8. Spawn power-ups
  updatedPowerUps = spawnPowerUps(
    { ...tempState, food: updatedFood },
    lastPowerUpSpawn
  )
  if (updatedPowerUps.length > state.powerUps.length) {
    newLastPowerUpSpawn = newTick
  }

  // 9. Clean old popups
  const activePopups = [
    ...state.scorePopups.filter((p) => newTick - p.createdAt < 8),
    ...newPopups,
  ]

  // 10. Check win condition
  const aliveSnakes = updatedSnakes.filter((s) => s.isAlive)
  let winner: Snake | null = null
  let status: GameState['status'] = state.status

  if (aliveSnakes.length <= 1 && updatedSnakes.length > 1) {
    status = 'finished'
    if (aliveSnakes.length === 1) {
      winner = aliveSnakes[0]
    } else {
      // All died at same time - highest score wins
      winner = [...updatedSnakes].sort((a, b) => b.score - a.score)[0]
    }
  }

  return {
    state: {
      ...state,
      status: status as GameState['status'],
      tick: newTick,
      snakes: updatedSnakes,
      food: updatedFood,
      powerUps: updatedPowerUps,
      winner,
      scorePopups: activePopups,
    },
    lastPowerUpSpawn: newLastPowerUpSpawn,
    newPopups,
  }
}
