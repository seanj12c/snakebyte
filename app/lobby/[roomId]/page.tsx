'use client'

import { use, useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useGameChannel } from '@/hooks/useGameChannel'
import { createClient } from '@/lib/supabase/client'
import ChatBox from '@/components/lobby/ChatBox'
import { getPlayerColor } from '@/lib/utils/getPlayerColor'
import { debounce } from '@/lib/utils/debounce'

interface LobbyPlayer {
  userId: string
  username: string
  isReady: boolean
  slot: number
}

interface RoomDetails {
  id: string
  name: string
  code: string
  host_id: string
  max_players: number
  grid_size: number
  game_speed: 'slow' | 'normal' | 'fast'
  status: string
}

export default function LobbyPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = use(params)
  const { user, profile, loading } = useAuth()
  const router = useRouter()

  const [room, setRoom] = useState<RoomDetails | null>(null)
  const [players, setPlayers] = useState<LobbyPlayer[]>([])
  const [mySlot, setMySlot] = useState<number>(1)
  const [isReady, setIsReady] = useState(false)
  const [chatMessages, setChatMessages] = useState<{ userId: string; username: string; text: string; timestamp: number }[]>([])

  // Fetch Room Info on Mount
  const fetchRoomInfo = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomId}`)
      if (!res.ok) {
        router.push('/dashboard')
        return
      }
      const data = await res.json()
      setRoom(data)

      // Set players slot directly from database
      if (data.room_players) {
        const list = data.room_players.map((rp: any) => ({
          userId: rp.user_id,
          username: rp.profile.username,
          isReady: rp.is_ready,
          slot: rp.slot,
        }))
        list.sort((a: any, b: any) => a.slot - b.slot)
        setPlayers(list)

        // Find my slot in existing players database (if any)
        if (user) {
          const me = data.room_players.find((p: any) => p.user_id === user.id)
          if (me) {
            setMySlot(me.slot)
            setIsReady(me.is_ready)
          }
        }
      }
    } catch (err) {
      console.error(err)
    }
  }, [roomId, user, router])

  const debouncedFetchRoomInfo = useCallback(
    debounce(() => {
      fetchRoomInfo()
    }, 400),
    [fetchRoomInfo]
  )

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
      return
    }
    if (user) {
      fetchRoomInfo()

      // Realtime subscription to database changes for player list
      const supabase = createClient()
      const channel = supabase
        .channel(`room_players_db:${roomId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'room_players',
            filter: `room_id=eq.${roomId}`,
          },
          () => {
            debouncedFetchRoomInfo()
          }
        )
        .subscribe()

      // Cleanup: remove player from room when tab is closed or navigated away
      const cleanupUrl = `/api/rooms/${roomId}/leave`

      const handleBeforeUnload = () => {
        // Use sendBeacon for reliable delivery during page unload
        navigator.sendBeacon(cleanupUrl)
      }

      const handlePageHide = (e: PageTransitionEvent) => {
        // pagehide with persisted=false means the page is being discarded
        if (!e.persisted) {
          navigator.sendBeacon(cleanupUrl)
        }
      }

      window.addEventListener('beforeunload', handleBeforeUnload)
      window.addEventListener('pagehide', handlePageHide)

      return () => {
        channel.unsubscribe()
        window.removeEventListener('beforeunload', handleBeforeUnload)
        window.removeEventListener('pagehide', handlePageHide)
      }
    }
  }, [user, loading, fetchRoomInfo, debouncedFetchRoomInfo, roomId, router])

  // Presence Sync Handler (kept for general online tracking, but no longer controls the main player slots list)
  const handlePresenceSync = useCallback((presenceState: any) => {
    // Relying on database triggers for lobby slot display
  }, [])

  const handleGameStartBroadcast = useCallback(() => {
    router.push(`/game/${roomId}`)
  }, [roomId, router])

  const handleChatMessage = useCallback((msg: any) => {
    setChatMessages((prev) => [...prev, msg])
  }, [])

  const isHost = room?.host_id === user?.id

  // Hook Up Realtime channel
  const {
    isConnected,
    broadcastGameStart,
    sendChatMessage,
    updatePresence,
  } = useGameChannel({
    roomId,
    userId: user?.id || '',
    username: profile?.username || 'Player',
    slot: mySlot,
    isHost,
    onPresenceSync: handlePresenceSync,
    onGameStart: handleGameStartBroadcast,
    onChatMessage: handleChatMessage,
  })

  // Start the match
  const handleStartMatch = async () => {
    if (!isHost || !room) return
    const readyPlayers = players.filter((p) => p.isReady || p.userId === room.host_id)
    if (readyPlayers.length < 1) {
      alert('No players are ready to start!')
      return
    }

    try {
      // Update room status to starting
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      const { error } = await supabase
        .from('rooms')
        .update({ status: 'in_progress', started_at: new Date().toISOString() })
        .eq('id', roomId)

      if (error) throw error

      // Tell all players to load game page
      await broadcastGameStart()
      // Give a tiny delay for network package to flush before unmounting channel
      await new Promise((resolve) => setTimeout(resolve, 200))
      
      router.push(`/game/${roomId}`)
    } catch (err) {
      console.error(err)
      alert('Failed to start game')
    }
  }

  // Toggle my ready status
  const handleToggleReady = async () => {
    const nextReady = !isReady
    setIsReady(nextReady)

    // Update in database
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      await supabase
        .from('room_players')
        .update({ is_ready: nextReady })
        .eq('room_id', roomId)
        .eq('user_id', user?.id)
    } catch (err) {
      console.error('Database ready toggle failed:', err)
    }

    // Update in presence metadata
    updatePresence({ isReady: nextReady })
  }

  const handleLeaveRoom = async () => {
    try {
      await fetch(`/api/rooms/${roomId}/leave`, { method: 'POST' })
      router.push('/dashboard')
    } catch (err) {
      console.error(err)
      router.push('/dashboard')
    }
  }

  if (loading || !room || !user) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="text-xl font-semibold text-slate-300 animate-pulse">Entering Lobby...</div>
      </div>
    )
  }

  return (
    <div className="lobby-container">
      {/* Main Lobby Column */}
      <div className="lobby-main">
        <div className="glass lobby-header-box">
          <div>
            <h1 className="text-2xl font-bold mb-1">{room.name}</h1>
            <p className="text-sm text-slate-400">
              Host: {isHost ? 'You' : players.find((p) => p.userId === room.host_id)?.username || 'Host'} | Size: {room.grid_size}x{room.grid_size} | Speed: {room.game_speed}
            </p>
          </div>

          <div className="invite-box">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Invite Code:</span>
            <span className="invite-code">{room.code}</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(room.code)
                alert('Invite code copied to clipboard!')
              }}
              className="text-indigo-400 hover:text-indigo-300 text-sm ml-2"
            >
              📋
            </button>
          </div>
        </div>

        {/* 4 Player Slots */}
        <div className="slots-grid">
          {[1, 2, 3, 4].map((slotNum) => {
            const player = players.find((p) => p.slot === slotNum)
            const color = getPlayerColor(slotNum)

            if (player) {
              const isPlayerHost = player.userId === room.host_id
              return (
                <div key={slotNum} className="player-slot filled">
                  <div className="slot-avatar" style={{ backgroundColor: color, color: '#0f172a' }}>
                    {player.username[0].toUpperCase()}
                  </div>
                  <span className="slot-username text-center truncate w-full max-w-[150px]">
                    {player.username} {isPlayerHost && '👑'}
                  </span>
                  <span className={`slot-ready-status ${player.isReady || isPlayerHost ? 'ready' : 'not-ready'}`}>
                    {isPlayerHost || player.isReady ? 'READY' : 'NOT READY'}
                  </span>
                </div>
              )
            } else {
              return (
                <div key={slotNum} className="player-slot empty">
                  <span className="text-2xl opacity-40">👤</span>
                  <span className="text-xs font-semibold uppercase tracking-wider">Waiting for player...</span>
                </div>
              )
            }
          })}
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button onClick={handleLeaveRoom} className="btn btn-secondary px-6">
            Leave Room
          </button>
          
          <button
            onClick={handleToggleReady}
            disabled={isHost}
            className={`btn flex-1 ${isReady ? 'btn-secondary' : 'btn-primary'}`}
          >
            {isHost ? 'Ready (Host is always ready)' : isReady ? 'Cancel Ready' : 'Ready Up'}
          </button>

          {isHost && (
            <button
              onClick={handleStartMatch}
              className="btn btn-primary flex-1 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500"
            >
              Start Game 🚀
            </button>
          )}
        </div>
      </div>

      {/* Right Column - Chat */}
      <div>
        <ChatBox
          messages={chatMessages}
          onSend={(text) => sendChatMessage(text)}
        />
      </div>
    </div>
  )
}
