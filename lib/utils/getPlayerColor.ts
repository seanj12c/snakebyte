import { PLAYER_COLORS, PLAYER_GLOW_COLORS } from '@/lib/game/constants'

export function getPlayerColor(slot: number): string {
  return PLAYER_COLORS[(slot - 1) % PLAYER_COLORS.length]
}

export function getPlayerGlowColor(slot: number): string {
  return PLAYER_GLOW_COLORS[(slot - 1) % PLAYER_GLOW_COLORS.length]
}
