export interface UserProfile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  total_wins: number
  total_games: number
  best_score: number
  total_score: number
  created_at: string
  updated_at: string
  coins?: number
  level?: number
  xp?: number
  equipped_skin?: string
}

export interface UserScore {
  id: string
  user_id: string
  room_id: string | null
  score: number
  food_eaten: number
  survival_time_seconds: number
  is_winner: boolean
  created_at: string
}

export interface LeaderboardEntry {
  score: number
  food_eaten: number
  created_at: string
  username: string
  avatar_url: string | null
  user_id: string
}
