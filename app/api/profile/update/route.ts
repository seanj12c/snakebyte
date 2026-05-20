import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { displayName, avatarUrl } = body

    if (displayName && displayName.trim().length < 2) {
      return NextResponse.json({ error: 'Display Name must be at least 2 characters' }, { status: 400 })
    }

    if (displayName && displayName.trim().length > 30) {
      return NextResponse.json({ error: 'Display Name cannot exceed 30 characters' }, { status: 400 })
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString()
    }

    if (displayName !== undefined) {
      updates.display_name = displayName.trim()
    }

    if (avatarUrl !== undefined) {
      updates.avatar_url = avatarUrl
    }

    const { data: updated, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, profile: updated })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
