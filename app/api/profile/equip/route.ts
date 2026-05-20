import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { cosmeticId } = body

  if (!cosmeticId) {
    return NextResponse.json({ error: 'Cosmetic ID is required' }, { status: 400 })
  }

  // Everyone owns 'default' skin
  if (cosmeticId !== 'default') {
    // Check ownership in user_cosmetics
    const { data: owns, error: ownsError } = await supabase
      .from('user_cosmetics')
      .select('id')
      .eq('user_id', user.id)
      .eq('cosmetic_id', cosmeticId)
      .single()

    if (ownsError || !owns) {
      return NextResponse.json({ error: 'You do not own this cosmetic skin' }, { status: 400 })
    }
  }

  // Update profile
  const { data: profile, error: updateError } = await supabase
    .from('profiles')
    .update({ equipped_skin: cosmeticId })
    .eq('id', user.id)
    .select()
    .single()

  if (updateError) {
    return NextResponse.json({ error: 'Failed to equip cosmetic' }, { status: 500 })
  }

  return NextResponse.json({ success: true, equippedSkin: cosmeticId, profile })
}
