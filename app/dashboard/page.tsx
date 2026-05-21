'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'

interface RoomItem {
  id: string
  code: string
  name: string
  max_players: number
  grid_size: number
  game_speed: 'slow' | 'normal' | 'fast'
  host: {
    username: string
  }
  playerCount: number
}

export default function DashboardPage() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()

  const [rooms, setRooms] = useState<RoomItem[]>([])
  const [roomsLoading, setRoomsLoading] = useState(true)

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showJoinModal, setShowJoinModal] = useState(false)

  // Create Form Settings
  const [roomName, setRoomName] = useState('')
  const [maxPlayers, setMaxPlayers] = useState(4)
  const [gridSize, setGridSize] = useState(20)
  const [gameSpeed, setGameSpeed] = useState<'slow' | 'normal' | 'fast'>('normal')
  const [isPrivate, setIsPrivate] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState('')

  // Join Code Form
  const [joinCode, setJoinCode] = useState('')
  const [joinLoading, setJoinLoading] = useState(false)
  const [joinError, setJoinError] = useState('')

  // Fetch rooms list
  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch('/api/rooms')
      if (res.ok) {
        const data = await res.json()
        setRooms(data)
      }
    } catch (err) {
      console.error('Error fetching rooms:', err)
    } finally {
      setRoomsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login')
      return
    }

    if (user) {
      fetchRooms()
      const interval = setInterval(fetchRooms, 15000)
      return () => clearInterval(interval)
    }
  }, [user, loading, router, fetchRooms])

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError('')
    setCreateLoading(true)

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: roomName || `${profile?.username || 'Player'}'s Room`,
          maxPlayers,
          gridSize,
          gameSpeed,
          isPrivate,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create room')
      }

      router.push(`/lobby/${data.roomId}`)
    } catch (err: any) {
      setCreateError(err.message || 'An error occurred')
      setCreateLoading(false)
    }
  }

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setJoinError('')
    setJoinLoading(true)

    if (joinCode.length !== 6) {
      setJoinError('Room code must be exactly 6 characters')
      setJoinLoading(false)
      return
    }

    try {
      // Find room by code
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      const { data: room, error: roomErr } = await supabase
        .from('rooms')
        .select('id')
        .eq('code', joinCode.toUpperCase())
        .single()

      if (roomErr || !room) {
        throw new Error('Room not found with that code')
      }

      // Join room
      const joinRes = await fetch(`/api/rooms/${room.id}/join`, {
        method: 'POST',
      })
      const joinData = await joinRes.json()

      if (!joinRes.ok) {
        throw new Error(joinData.error || 'Failed to join room')
      }

      router.push(`/lobby/${room.id}`)
    } catch (err: any) {
      setJoinError(err.message || 'An error occurred')
      setJoinLoading(false)
    }
  }

  const handleJoinRoomDirect = async (roomId: string) => {
    try {
      const res = await fetch(`/api/rooms/${roomId}/join`, {
        method: 'POST',
      })
      const data = await res.json()

      if (!res.ok) {
        alert(data.error || 'Failed to join room')
        return
      }

      router.push(`/lobby/${roomId}`)
    } catch (err) {
      console.error(err)
      alert('Error joining room')
    }
  }

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="text-xl font-semibold text-slate-300 animate-pulse">Loading Arena...</div>
      </div>
    )
  }

  return (
    <div className="dashboard-grid">
      {/* Left side - Header, Quick Actions, Public Rooms */}
      <div className="flex flex-col gap-8">
        <div className="dashboard-hero">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-2">
              Welcome back, <span className="text-indigo-400">{profile?.username || 'Player'}</span>!
            </h1>
            <p className="text-slate-400 text-sm md:text-base">
              Ready to claim your victory on the grid? Create a room to host or join an ongoing public match.
            </p>
          </div>

          <div className="dashboard-actions">
            <button onClick={() => { setRoomName(''); setShowCreateModal(true) }} className="btn btn-primary px-6 py-3">
              ➕ Create Room
            </button>
            <button onClick={() => { setJoinCode(''); setJoinError(''); setShowJoinModal(true) }} className="btn btn-secondary px-6 py-3">
              🔑 Join by Code
            </button>
          </div>
        </div>

        {/* Public Rooms List */}
        <div className="room-list-container">
          <div className="room-list-header">
            <h2 className="text-xl font-bold">Public Rooms</h2>
            <button onClick={fetchRooms} className="text-sm text-indigo-400 hover:underline">
              Refresh 🔄
            </button>
          </div>

          {roomsLoading ? (
            <div className="text-center py-12 text-slate-500">Searching for waiting rooms...</div>
          ) : rooms.length === 0 ? (
            <div className="glass p-12 rounded-xl text-center text-slate-400">
              No public waiting rooms found. Host one and invite your friends!
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {rooms.map((room) => (
                <div key={room.id} className="room-row">
                  <div className="room-info">
                    <span className="room-name-title">{room.name}</span>
                    <div className="room-meta">
                      <span>👤 Host: {room.host.username}</span>
                      <span>📏 Grid: {room.grid_size}x{room.grid_size}</span>
                      <span>⚡ Speed: {room.game_speed}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-slate-300 font-semibold text-sm">
                      {room.playerCount} / {room.max_players} Players
                    </span>
                    <button
                      onClick={() => handleJoinRoomDirect(room.id)}
                      disabled={room.playerCount >= room.max_players}
                      className={`btn btn-sm ${room.playerCount >= room.max_players ? 'btn-secondary opacity-50 cursor-not-allowed' : 'btn-primary'}`}
                    >
                      Join Match
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right side - User Quick Stats */}
      <div className="flex flex-col gap-6">
        {/* Loot & Customization Shop Card */}
        <div className="glass p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl pointer-events-none">🎁</div>
          <h3 className="font-bold text-lg mb-2 text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-pink-500">Loot & Customization</h3>
          <p className="text-xs text-slate-400 mb-6">Spend coins to draw random snake skins and customize your look.</p>

          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🪙</span>
              <div className="flex flex-col">
                <span className="text-lg font-bold text-yellow-400">{profile?.coins || 0}</span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest">Coins</span>
              </div>
            </div>
            <div className="h-8 w-[1px] bg-slate-800" />
            <div className="flex flex-col text-right">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Level {profile?.level || 1}</span>
              <span className="text-[10px] text-slate-500">{profile?.xp || 0} / {(profile?.level || 1) * 500} XP</span>
            </div>
          </div>

          <button
            onClick={() => router.push('/shop')}
            className="btn btn-primary w-full py-3 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 font-semibold"
          >
            Enter Cosmetic Shop 🐍
          </button>
        </div>

        <div className="glass p-6 rounded-2xl">
          <h3 className="font-bold text-lg mb-6 text-indigo-300">Your Stats</h3>
          <div className="dashboard-stats">
            <div className="stat-card">
              <span className="stat-val">{profile?.total_wins || 0}</span>
              <span className="stat-label">Wins 🏆</span>
            </div>
            <div className="stat-card">
              <span className="stat-val">{profile?.total_games || 0}</span>
              <span className="stat-label">Games 🎮</span>
            </div>
            <div className="stat-card">
              <span className="stat-val">{profile?.best_score || 0}</span>
              <span className="stat-label">Best Score ⭐</span>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-slate-800 text-center">
            <span className="text-sm text-slate-400">Total Accumulative Score</span>
            <span className="block text-2xl font-bold text-slate-200 mt-1">{profile?.total_score || 0}</span>
          </div>
        </div>

        <div className="glass p-6 rounded-2xl flex flex-col gap-4">
          <h3 className="font-bold text-md text-slate-300">How to Play</h3>
          <ul className="text-sm text-slate-400 flex flex-col gap-2 list-disc list-inside">
            <li>Control direction using <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-xs text-indigo-300">WASD</kbd> or <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-xs text-indigo-300">Arrows</kbd>.</li>
            <li>Eat red food to grow and gain <span className="text-emerald-400">+10 pts</span>.</li>
            <li>Eat glowing stars for golden food worth <span className="text-yellow-400">+30 pts</span>.</li>
            <li>Grab powerups: ⚡ Speed, 🛡️ Shield, ⭐ 2x Points, 👻 Ghost mode.</li>
            <li>Avoid crashing into walls, your body, or opponents!</li>
          </ul>
        </div>
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="glass modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold mb-6 text-indigo-300">Create Game Room</h2>
            <form onSubmit={handleCreateRoom} className="flex flex-col gap-5">
              <div className="form-group">
                <label>Room Name</label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder={`${profile?.username || 'Player'}'s Room`}
                  maxLength={25}
                  className="form-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label>Max Players</label>
                  <select
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                    className="form-input"
                  >
                    <option value={2}>2 Players</option>
                    <option value={3}>3 Players</option>
                    <option value={4}>4 Players</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Grid Size</label>
                  <select
                    value={gridSize}
                    onChange={(e) => setGridSize(Number(e.target.value))}
                    className="form-input"
                  >
                    <option value={15}>15 x 15 (Small)</option>
                    <option value={20}>20 x 20 (Medium)</option>
                    <option value={25}>25 x 25 (Large)</option>
                    <option value={30}>30 x 30 (Extra Large)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Game Speed</label>
                <select
                  value={gameSpeed}
                  onChange={(e) => setGameSpeed(e.target.value as any)}
                  className="form-input"
                >
                  <option value="slow">Slow (200ms tick)</option>
                  <option value="normal">Normal (150ms tick)</option>
                  <option value="fast">Fast (100ms tick)</option>
                </select>
              </div>

              <div className="flex items-center gap-3 py-2">
                <input
                  type="checkbox"
                  id="isPrivate"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="isPrivate" className="text-sm font-semibold text-slate-300 cursor-pointer">
                  Make Private Room (Invite code only)
                </label>
              </div>

              {createError && <p className="form-error">{createError}</p>}

              <div className="flex gap-4 mt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={createLoading} className="btn btn-primary flex-1">
                  {createLoading ? 'Creating...' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Code Modal */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="glass modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl font-bold mb-4 text-indigo-300">Join Room by Code</h2>
            <p className="text-slate-400 text-sm mb-6">
              Enter the 6-character room invite code to join a private or public lobby.
            </p>
            <form onSubmit={handleJoinByCode} className="flex flex-col gap-5">
              <div className="form-group">
                <label>Invite Code</label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="X Y Z 1 2 3"
                  maxLength={6}
                  required
                  className="form-input text-center text-xl tracking-widest font-mono font-bold"
                />
              </div>

              {joinError && <p className="form-error">{joinError}</p>}

              <div className="flex gap-4 mt-2">
                <button type="button" onClick={() => setShowJoinModal(false)} className="btn btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={joinLoading} className="btn btn-primary flex-1">
                  {joinLoading ? 'Joining...' : 'Join Game'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
