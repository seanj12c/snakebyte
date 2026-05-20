import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Get current user profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('coins')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 })
  }

  const ROLL_COST = 200
  if (profile.coins < ROLL_COST) {
    return NextResponse.json({ error: 'Insufficient coins. You need 200 coins.' }, { status: 400 })
  }

  // Fetch all cosmetics to determine which ones match the roll
  const { data: cosmetics, error: cosmeticsError } = await supabase
    .from('cosmetics')
    .select('*')

  if (cosmeticsError || !cosmetics || cosmetics.length === 0) {
    return NextResponse.json({ error: 'No cosmetics found in database' }, { status: 500 })
  }

  // Weighted rarity selector
  // Common: 50%, Uncommon: 25%, Epic: 20%, Legendary: 5%
  const roll = Math.random() * 100
  let selectedRarity: 'Common' | 'Uncommon' | 'Epic' | 'Legendary' = 'Common'
  if (roll <= 5) {
    selectedRarity = 'Legendary'
  } else if (roll <= 25) {
    selectedRarity = 'Epic'
  } else if (roll <= 50) {
    selectedRarity = 'Uncommon'
  } else {
    selectedRarity = 'Common'
  }

  // Filter cosmetics matching the chosen rarity
  let options = cosmetics.filter((c) => c.rarity === selectedRarity)

  // Fallback if no cosmetics match (e.g. database seeds missing)
  if (options.length === 0) {
    options = cosmetics
  }

  const chosenCosmetic = options[Math.floor(Math.random() * options.length)]

  // Deduct coins
  const { error: deductError } = await supabase
    .from('profiles')
    .update({ coins: profile.coins - ROLL_COST })
    .eq('id', user.id)

  if (deductError) {
    return NextResponse.json({ error: 'Transaction failed' }, { status: 500 })
  }

  // Try to insert into user_cosmetics inventory
  const { error: insertError } = await supabase
    .from('user_cosmetics')
    .insert({
      user_id: user.id,
      cosmetic_id: chosenCosmetic.id,
    })

  let isDuplicate = false
  const REFUND_AMOUNT = 50

  if (insertError) {
    // If uniqueness constraint fails, it is a duplicate!
    if (insertError.code === '23505') {
      isDuplicate = true
      // Refund duplicate coins
      await supabase
        .from('profiles')
        .update({ coins: profile.coins - ROLL_COST + REFUND_AMOUNT })
        .eq('id', user.id)
    } else {
      // Revert deduction on other errors
      await supabase
        .from('profiles')
        .update({ coins: profile.coins })
        .eq('id', user.id)
      return NextResponse.json({ error: 'Failed to claim cosmetic' }, { status: 500 })
    }
  }

  // Fetch updated coins balance
  const { data: updatedProfile } = await supabase
    .from('profiles')
    .select('coins')
    .eq('id', user.id)
    .single()

  return NextResponse.json({
    cosmetic: chosenCosmetic,
    isDuplicate,
    refundAmount: isDuplicate ? REFUND_AMOUNT : 0,
    newBalance: updatedProfile?.coins || 0,
  })
}
