import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Check room exists and is waiting
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('*, room_players(*)')
    .eq('id', roomId)
    .single()

  if (roomError || !room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 })
  }

  if (room.status !== 'waiting') {
    return NextResponse.json({ error: 'Game already started' }, { status: 400 })
  }

  const players = room.room_players as Array<{ user_id: string; slot: number }>

  if (players.length >= room.max_players) {
    return NextResponse.json({ error: 'Room is full' }, { status: 400 })
  }

  // Check if already in room
  if (players.some((p) => p.user_id === user.id)) {
    return NextResponse.json({ error: 'Already in room', alreadyJoined: true }, { status: 200 })
  }

  // Find next available slot
  const usedSlots = players.map((p) => p.slot)
  let slot = 1
  while (usedSlots.includes(slot)) slot++

  const { error: joinError } = await supabase
    .from('room_players')
    .insert({
      room_id: roomId,
      user_id: user.id,
      slot,
      is_ready: false,
    })

  if (joinError) {
    return NextResponse.json({ error: joinError.message }, { status: 500 })
  }

  return NextResponse.json({ slot })
}
