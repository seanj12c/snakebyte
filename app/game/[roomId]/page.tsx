'use client'

import { use, useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useGame } from '@/hooks/useGame'
import { useGameChannel } from '@/hooks/useGameChannel'
import { useKeyboard } from '@/hooks/useKeyboard'
import { useSwipe } from '@/hooks/useSwipe'
import GameCanvas from '@/components/game/GameCanvas'
import GameHUD from '@/components/game/GameHUD'
import GameOverModal from '@/components/game/GameOverModal'
import MobileControls from '@/components/game/MobileControls'
import ChatBox from '@/components/lobby/ChatBox'
import { getPlayerColor } from '@/lib/utils/getPlayerColor'
import type { GameState } from '@/types/game'
import { toSyncPayload } from '@/lib/game/syncPayload'

interface RoomDetails {
  id: string
  name: string
  host_id: string
  grid_size: number
  game_speed: 'slow' | 'normal' | 'fast'
  room_players: {
    user_id: string
    slot: number
    is_ready: boolean
    profile: {
      username: string
      avatar_url: string | null
      equipped_skin?: string
    }
  }[]
}

export default function GamePage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = use(params)
  const { user, profile, loading } = useAuth()
  const router = useRouter()

  const [room, setRoom] = useState<RoomDetails | null>(null)
  const [mySlot, setMySlot] = useState<number>(1)
  const [chatMessages, setChatMessages] = useState<{ userId: string; username: string; text: string; timestamp: number }[]>([])
  const [showDpad, setShowDpad] = useState(false)
  const canvasContainerRef = useRef<HTMLDivElement>(null)

  // Fetch Room Info on mount
  const fetchRoomInfo = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomId}`)
      if (!res.ok) {
        router.push('/dashboard')
        return
      }
      const data = await res.json()
      setRoom(data)

      if (user && data.room_players) {
        const me = data.room_players.find((p: any) => p.user_id === user.id)
        if (me) {
          setMySlot(me.slot)
        }
      }
    } catch (err) {
      console.error(err)
      router.push('/dashboard')
    }
  }, [roomId, user, router])

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
      return
    }
    if (user) {
      fetchRoomInfo()
    }
  }, [user, loading, fetchRoomInfo, router])

  // Detect Touch Device
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShowDpad('ontouchstart' in window || navigator.maxTouchPoints > 0)
    }
  }, [])

  const isHost = room?.host_id === user?.id
  const formattedPlayers = room?.room_players.map((p) => ({
    id: p.user_id,
    username: p.profile.username,
    slot: p.slot,
    equippedSkin: p.profile.equipped_skin || 'default',
  })) || []

  // Host saves scores & finishes room
  const handleHostGameEnd = async (finalState: GameState) => {
    if (!isHost) return

    try {
      // 1. Send each player's scores to the scores API
      const savePromises = finalState.snakes.map((snake) => {
        const isWinner = finalState.winner?.id === snake.id
        return fetch('/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId,
            score: snake.score,
            foodEaten: snake.foodEaten,
            survivalTime: snake.survivalTime,
            isWinner,
          }),
        })
      })

      await Promise.all(savePromises)

      // 2. Update room status to finished
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      await supabase
        .from('rooms')
        .update({ status: 'finished', winner_id: finalState.winner?.id || null, ended_at: new Date().toISOString() })
        .eq('id', roomId)

      // 3. Broadcast end event to all players
      const scoresMap: Record<string, number> = {}
      finalState.snakes.forEach((s) => {
        scoresMap[s.id] = s.score
      })

      broadcastGameEnd({
        winner: finalState.winner?.username || 'No one',
        scores: scoresMap,
      })
    } catch (err) {
      console.error('Error saving game results:', err)
    }
  }

  // Hook Up Game Logic Hook
  const {
    gameState,
    mySnake,
    startCountdown,
    changeDirection,
    applyRemoteDirection,
    receiveState,
    stopGame,
  } = useGame({
    isHost,
    userId: user?.id || '',
    players: formattedPlayers,
    gridSize: room?.grid_size || 20,
    gameSpeed: room?.game_speed || 'normal',
    onStateUpdate: (state) => {
      if (isHost) {
        broadcastState(toSyncPayload(state))
      }
    },
    onGameEnd: handleHostGameEnd,
  })

  // Start game sequence on host when players list is populated
  useEffect(() => {
    if (isHost && formattedPlayers.length > 0 && !gameState) {
      startCountdown()
    }
  }, [isHost, formattedPlayers.length, gameState, startCountdown])

  // Realtime Broadcast Channels
  const handleGameStateBroadcast = useCallback((state: GameState) => {
    receiveState(state)
  }, [receiveState])

  const handleRemotePlayerInput = useCallback((playerId: string, direction: any) => {
    applyRemoteDirection(playerId, direction)
  }, [applyRemoteDirection])

  const handleChatMessage = useCallback((msg: any) => {
    setChatMessages((prev) => [...prev, msg])
  }, [])

  const {
    broadcastState,
    broadcastInput,
    broadcastGameEnd,
    sendChatMessage,
  } = useGameChannel({
    roomId,
    userId: user?.id || '',
    username: profile?.username || 'Player',
    slot: mySlot,
    isHost,
    onGameState: handleGameStateBroadcast,
    onPlayerInput: handleRemotePlayerInput,
    onChatMessage: handleChatMessage,
  })

  // Direction Changes
  const handleLocalDirectionChange = (dir: any) => {
    changeDirection(dir)
    if (!isHost) {
      broadcastInput(dir)
    }
  }

  // Bind Keyboard Inputs
  useKeyboard({
    onDirectionChange: handleLocalDirectionChange,
    currentDirection: mySnake?.direction || 'RIGHT',
    enabled: !!(gameState && gameState.status === 'playing' && mySnake?.isAlive),
  })

  // Bind Touch Swipes
  useSwipe({
    onDirectionChange: handleLocalDirectionChange,
    enabled: !!(gameState && gameState.status === 'playing' && mySnake?.isAlive),
    elementRef: canvasContainerRef,
  })

  // Return back to dashboard or restart lobby
  const handlePlayAgain = async () => {
    try {
      if (isHost) {
        // Reset room status back to waiting so players can ready up again
        const { createClient } = await import('@/lib/supabase/client')
        const supabase = createClient()
        await supabase
          .from('rooms')
          .update({ status: 'waiting', winner_id: null, started_at: null, ended_at: null })
          .eq('id', roomId)

        // Reset player readyness in database
        await supabase
          .from('room_players')
          .update({ is_ready: false, is_alive: true, score: 0 })
          .eq('room_id', roomId)
      }

      router.push(`/lobby/${roomId}`)
    } catch (err) {
      console.error(err)
      router.push('/dashboard')
    }
  }

  const handleBackToDashboard = () => {
    router.push('/dashboard')
  }

  if (loading || !room || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-semibold text-slate-300 animate-pulse">Initializing Game Session...</div>
      </div>
    )
  }

  return (
    <div className="game-page-container">
      {/* Game Board Column */}
      <div className="game-canvas-area">
        <GameHUD snakes={gameState?.snakes || []} tick={gameState?.tick || 0} />

        <div ref={canvasContainerRef} className="w-full max-w-[600px] relative">
          <GameCanvas gameState={gameState} />
        </div>

        {/* Mobile touch interface */}
        <MobileControls
          onDirectionChange={handleLocalDirectionChange}
          visible={showDpad && !!(gameState && gameState.status === 'playing' && mySnake?.isAlive)}
        />
      </div>

      {/* Side Bar Info & In-game Chat */}
      <div className="game-sidebar">
        <div className="glass player-list-box">
          <h3 className="player-list-title">Leaderboard</h3>
          <div className="player-list-items">
            {(gameState?.snakes || []).map((snake) => (
              <div key={snake.id} className="player-item">
                <div className="player-item-name">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: snake.isAlive ? snake.color : '#64748b' }}
                  />
                  <span className={`${!snake.isAlive ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                    {snake.username}
                  </span>
                </div>
                <span className="player-item-score">{snake.score}</span>
              </div>
            ))}
          </div>
        </div>

        <ChatBox
          messages={chatMessages}
          onSend={(text) => sendChatMessage(text)}
          collapsed={true}
        />
      </div>

      {/* Game Over Screen Overlay */}
      {gameState?.status === 'finished' && (
        <GameOverModal
          gameState={gameState}
          onPlayAgain={handlePlayAgain}
          onBackToDashboard={handleBackToDashboard}
        />
      )}
    </div>
  )
}
