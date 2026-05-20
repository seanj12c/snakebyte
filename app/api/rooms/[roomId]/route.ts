import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params
  const supabase = await createClient()

  const { data: room, error } = await supabase
    .from('rooms')
    .select(`
      *,
      room_players(
        *,
        profile:profiles(username, avatar_url, equipped_skin)
      )
    `)
    .eq('id', roomId)
    .single()

  if (error || !room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 })
  }

  return NextResponse.json(room)
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Only host can delete
  const { data: room } = await supabase
    .from('rooms')
    .select('host_id')
    .eq('id', roomId)
    .single()

  if (!room || room.host_id !== user.id) {
    return NextResponse.json({ error: 'Only the host can delete this room' }, { status: 403 })
  }

  await supabase.from('rooms').delete().eq('id', roomId)

  return NextResponse.json({ success: true })
}
