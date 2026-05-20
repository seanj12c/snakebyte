import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { roomId, score, foodEaten, survivalTime, isWinner } = body

  // Insert score record
  const { error: scoreError } = await supabase
    .from('scores')
    .insert({
      user_id: user.id,
      room_id: roomId,
      score,
      food_eaten: foodEaten,
      survival_time_seconds: survivalTime,
      is_winner: isWinner,
    })

  if (scoreError) {
    return NextResponse.json({ error: scoreError.message }, { status: 500 })
  }

  // Update profile stats & progression
  const { data: profile } = await supabase
    .from('profiles')
    .select('total_wins, total_games, best_score, total_score, coins, level, xp')
    .eq('id', user.id)
    .single()

  if (profile) {
    const coinsGained = 5 + (isWinner ? 100 : 0)
    const xpGained = 50 + (isWinner ? 200 : 0)

    let newXp = (profile.xp || 0) + xpGained
    let newLevel = profile.level || 1
    const xpRequirement = newLevel * 500

    if (newXp >= xpRequirement) {
      newXp -= xpRequirement
      newLevel += 1
    }

    await supabase
      .from('profiles')
      .update({
        total_games: profile.total_games + 1,
        total_score: profile.total_score + score,
        best_score: Math.max(profile.best_score, score),
        total_wins: isWinner ? profile.total_wins + 1 : profile.total_wins,
        coins: (profile.coins || 0) + coinsGained,
        xp: newXp,
        level: newLevel,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
  }

  return NextResponse.json({ success: true })
}
