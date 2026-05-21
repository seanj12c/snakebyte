import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// POST handler for sendBeacon (sends empty body with no Content-Type)
// Also handles explicit leave requests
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

  try {
    // Remove this player from the room
    await supabase
      .from('room_players')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', user.id)

    // Check if user was the host
    const { data: room } = await supabase
      .from('rooms')
      .select('host_id, room_players(user_id)')
      .eq('id', roomId)
      .single()

    if (room && room.host_id === user.id) {
      const remainingPlayers = (room.room_players as Array<{ user_id: string }>)
        .filter((p) => p.user_id !== user.id)

      if (remainingPlayers.length > 0) {
        // Transfer host to next player
        await supabase
          .from('rooms')
          .update({ host_id: remainingPlayers[0].user_id })
          .eq('id', roomId)
      } else {
        // No players left, delete the room
        await supabase
          .from('rooms')
          .delete()
          .eq('id', roomId)
      }
    }

    // Also check if room is now completely empty (even if user wasn't host)
    if (room) {
      const remainingPlayers = (room.room_players as Array<{ user_id: string }>)
        .filter((p) => p.user_id !== user.id)

      if (remainingPlayers.length === 0) {
        await supabase
          .from('rooms')
          .delete()
          .eq('id', roomId)
      }
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Leave room error:', err)
    return NextResponse.json({ error: err.message || 'Failed to leave room' }, { status: 500 })
  }
}
