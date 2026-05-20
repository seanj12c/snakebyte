import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()

  const { data: rooms, error } = await supabase
    .from('rooms')
    .select(`
      *,
      host:profiles!rooms_host_id_fkey(id, username, avatar_url),
      room_players(count)
    `)
    .eq('status', 'waiting')
    .eq('is_private', false)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const formatted = rooms?.map((room: Record<string, unknown>) => ({
    ...room,
    playerCount: Array.isArray(room.room_players) && room.room_players.length > 0
      ? (room.room_players[0] as Record<string, unknown>).count
      : 0,
  })) || []

  return NextResponse.json(formatted)
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { name, maxPlayers = 4, gridSize = 20, gameSpeed = 'normal', isPrivate = false } = body

  if (!name || name.trim().length < 1) {
    return NextResponse.json({ error: 'Room name is required' }, { status: 400 })
  }

  // Generate unique room code
  const { generateRoomCode } = await import('@/lib/utils/generateRoomCode')
  let code = generateRoomCode()

  // Ensure code is unique
  let codeExists = true
  while (codeExists) {
    const { data } = await supabase.from('rooms').select('id').eq('code', code).single()
    if (!data) codeExists = false
    else code = generateRoomCode()
  }

  // Create room
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .insert({
      code,
      name: name.trim(),
      host_id: user.id,
      max_players: maxPlayers,
      grid_size: gridSize,
      game_speed: gameSpeed,
      is_private: isPrivate,
    })
    .select()
    .single()

  if (roomError) {
    return NextResponse.json({ error: roomError.message }, { status: 500 })
  }

  // Add host as player in slot 1
  const { error: playerError } = await supabase
    .from('room_players')
    .insert({
      room_id: room.id,
      user_id: user.id,
      slot: 1,
      is_ready: false,
    })

  if (playerError) {
    return NextResponse.json({ error: playerError.message }, { status: 500 })
  }

  return NextResponse.json({ roomId: room.id, code: room.code })
}
