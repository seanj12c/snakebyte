import type { GameState } from '@/types/game'

/** Lighter payload for realtime broadcast — drops short-lived UI-only data. */
export function toSyncPayload(state: GameState): GameState {
  const now = Date.now()
  return {
    ...state,
    scorePopups: state.scorePopups.filter((p) => now - p.createdAt < 800),
  }
}
