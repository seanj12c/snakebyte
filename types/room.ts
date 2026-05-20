export interface Room {
  id: string
  code: string
  name: string
  host_id: string
  status: 'waiting' | 'starting' | 'in_progress' | 'finished'
  max_players: number
  is_private: boolean
  grid_size: number
  game_speed: 'slow' | 'normal' | 'fast'
  winner_id: string | null
  started_at: string | null
  ended_at: string | null
  created_at: string
}

export interface RoomPlayer {
  id: string
  room_id: string
  user_id: string
  slot: number
  is_ready: boolean
  is_alive: boolean
  score: number
  joined_at: string
}

export interface RoomWithHost extends Room {
  host: {
    id: string
    username: string
    avatar_url: string | null
  }
  playerCount: number
}

export interface RoomDetails extends Room {
  players: (RoomPlayer & {
    profile: {
      username: string
      avatar_url: string | null
    }
  })[]
}
