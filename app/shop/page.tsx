'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import confetti from 'canvas-confetti'

interface Cosmetic {
  id: string
  name: string
  rarity: 'Common' | 'Uncommon' | 'Epic' | 'Legendary'
  category: string
  cost_coins: number
  body_style: string
  color: string
}

export default function ShopPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  const [profile, setProfile] = useState<any>(null)
  const [cosmetics, setCosmetics] = useState<Cosmetic[]>([])
  const [ownedIds, setOwnedIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  // Gacha states
  const [rolling, setRolling] = useState(false)
  const [rollResult, setRollResult] = useState<any>(null)
  const [rollError, setRollError] = useState('')
  const [tickerSkin, setTickerSkin] = useState<Cosmetic | null>(null)

  const fetchShopData = useCallback(async () => {
    if (!user) return
    try {
      const supabase = createClient()
      
      // Fetch user profile
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(prof)

      // Fetch all cosmetics
      const { data: cosm } = await supabase
        .from('cosmetics')
        .select('*')
      setCosmetics(cosm || [])

      // Fetch user inventory
      const { data: inv } = await supabase
        .from('user_cosmetics')
        .select('cosmetic_id')
        .eq('user_id', user.id)
      
      const ids = inv?.map((i) => i.cosmetic_id) || []
      setOwnedIds(['default', ...ids])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login')
      return
    }
    if (user) {
      fetchShopData()
    }
  }, [user, authLoading, fetchShopData, router])

  // Gacha spin simulation
  const handleRollPack = async () => {
    if (rolling || (profile && profile.coins < 200)) return
    setRolling(true)
    setRollResult(null)
    setRollError('')

    try {
      const res = await fetch('/api/shop/roll', {
        method: 'POST',
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Roll failed')
      }

      // Play selection ticker animation
      let ticks = 0
      const maxTicks = 20
      const interval = setInterval(() => {
        const randSkin = cosmetics[Math.floor(Math.random() * cosmetics.length)]
        setTickerSkin(randSkin)
        ticks++

        if (ticks >= maxTicks) {
          clearInterval(interval)
          // Show actual result
          setRollResult(data)
          setTickerSkin(null)
          setRolling(false)
          setProfile((prev: any) => ({ ...prev, coins: data.newBalance }))

          // Add to local inventory if not duplicate
          if (!data.isDuplicate) {
            setOwnedIds((prev) => [...prev, data.cosmetic.id])
            // Trigger confetti for new unlock!
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#6366f1', '#fbbf24', '#f43f5e', '#22c55e'],
            })
          } else {
            // Trigger minor sparklers for duplicate
            confetti({
              particleCount: 30,
              spread: 40,
              origin: { y: 0.6 },
              colors: ['#a1a1aa', '#64748b'],
            })
          }
        }
      }, 100)
    } catch (err: any) {
      setRollError(err.message || 'Server error occurred')
      setRolling(false)
    }
  }

  // Equip cosmetic skin
  const handleEquip = async (cosmeticId: string) => {
    try {
      const res = await fetch('/api/profile/equip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cosmeticId }),
      })
      const data = await res.json()

      if (!res.ok) {
        alert(data.error || 'Failed to equip skin')
        return
      }

      setProfile((prev: any) => ({ ...prev, equipped_skin: cosmeticId }))
    } catch (err) {
      console.error(err)
      alert('Network issue occurred')
    }
  }

  const getRarityBadgeStyle = (rarity: Cosmetic['rarity']) => {
    switch (rarity) {
      case 'Legendary':
        return 'bg-gradient-to-r from-amber-400 to-yellow-600 text-slate-950 font-bold border border-yellow-300'
      case 'Epic':
        return 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold'
      case 'Uncommon':
        return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
      default:
        return 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
    }
  }

  const getCardBorder = (rarity: Cosmetic['rarity'], isEquipped: boolean) => {
    if (isEquipped) return 'border-2 border-indigo-500 ring-2 ring-indigo-500/30'
    switch (rarity) {
      case 'Legendary':
        return 'border border-yellow-500/30 hover:border-yellow-500'
      case 'Epic':
        return 'border border-purple-500/30 hover:border-purple-500'
      case 'Uncommon':
        return 'border border-emerald-500/30 hover:border-emerald-500'
      default:
        return 'border border-slate-700 hover:border-slate-600'
    }
  }

  if (authLoading || loading || !profile) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="text-xl font-semibold text-slate-300 animate-pulse">Loading Cosmetic Shop...</div>
      </div>
    )
  }

  const xpNeeded = profile.level * 500
  const xpPercent = Math.min(100, Math.round(((profile.xp || 0) / xpNeeded) * 100))

  return (
    <div className="profile-container max-w-6xl mx-auto py-12 px-4">
      {/* Header and User Profile Bar */}
      <div className="flex justify-between items-center flex-wrap gap-6 mb-8">
        <div>
          <button onClick={() => router.push('/dashboard')} className="btn btn-secondary py-2 px-4 mb-4">
            ⬅️ Back to Arena
          </button>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-500">
            Loot & Customization
          </h1>
        </div>

        {/* Currency and Progression status */}
        <div className="glass p-4 rounded-2xl flex gap-6 items-center flex-wrap min-w-[300px]">
          <div className="flex flex-col">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Level {profile.level}</span>
            <div className="w-32 bg-slate-900 rounded-full h-2 mt-1 overflow-hidden">
              <div className="bg-indigo-500 h-full transition-all duration-300" style={{ width: `${xpPercent}%` }} />
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5">{profile.xp} / {xpNeeded} XP</span>
          </div>

          <div className="h-8 w-[1px] bg-slate-800" />

          <div className="flex items-center gap-2">
            <span className="text-2xl">🪙</span>
            <div className="flex flex-col">
              <span className="text-lg font-bold text-yellow-400">{profile.coins}</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest">Coins</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Left column Gacha Roll / Right column Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Roll Pack */}
        <div className="glass p-6 rounded-3xl flex flex-col justify-between items-center relative overflow-hidden min-h-[450px]">
          <div className="absolute inset-0 bg-indigo-500/5 blur-3xl pointer-events-none" />

          <div className="text-center w-full">
            <h2 className="text-xl font-bold mb-2 text-slate-100">Gacha Lootbox</h2>
            <p className="text-xs text-slate-400 mb-6">Draw a random cosmetic body style skin!</p>
          </div>

          {/* Core Spinner Box */}
          <div className="w-full flex items-center justify-center py-8">
            <div className="w-64 h-64 rounded-2xl border border-slate-800 bg-slate-950/60 relative flex flex-col items-center justify-center overflow-hidden shadow-2xl">
              
              {rolling && tickerSkin && (
                <div className="text-center animate-bounce">
                  <div className="w-16 h-16 rounded-full mx-auto mb-4 border border-slate-700 flex items-center justify-center text-3xl shadow-lg" style={{ backgroundColor: tickerSkin.color }}>
                    🐍
                  </div>
                  <span className="text-sm font-semibold text-slate-300 block">{tickerSkin.name}</span>
                  <span className="text-[10px] text-indigo-400 font-bold uppercase">{tickerSkin.rarity}</span>
                </div>
              )}

              {!rolling && rollResult && (
                <div className="text-center animate-fade-in p-4">
                  <div className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-4xl shadow-2xl border-2 border-slate-100/20" style={{ backgroundColor: rollResult.cosmetic.color }}>
                    🐍
                  </div>
                  <span className="text-lg font-extrabold text-slate-100 block">{rollResult.cosmetic.name}</span>
                  <span className={`text-xs inline-block px-2.5 py-0.5 rounded-full mt-1 mb-3 ${getRarityBadgeStyle(rollResult.cosmetic.rarity)}`}>
                    {rollResult.cosmetic.rarity}
                  </span>

                  {rollResult.isDuplicate ? (
                    <div className="bg-amber-500/10 border border-amber-500/20 p-2 rounded-xl text-xs text-amber-400">
                      Duplicate skin! <br/>Converted to <span className="font-bold">+50 🪙</span>
                    </div>
                  ) : (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-xl text-xs text-emerald-400 font-semibold">
                      🎉 New Skin Unlocked!
                    </div>
                  )}
                </div>
              )}

              {!rolling && !rollResult && (
                <div className="text-center opacity-60">
                  <span className="text-5xl block mb-4">🎁</span>
                  <span className="text-xs text-slate-400">Ready to Open</span>
                </div>
              )}
            </div>
          </div>

          {/* Roll Button */}
          <div className="w-full text-center mt-6">
            {rollError && <p className="text-rose-400 text-xs mb-3">{rollError}</p>}
            <button
              onClick={handleRollPack}
              disabled={rolling || profile.coins < 200}
              className="btn btn-primary w-full py-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-bold rounded-2xl shadow-lg hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {rolling ? 'Unboxing...' : 'Roll Basic Pack (200 🪙)'}
            </button>
            <p className="text-[10px] text-slate-500 mt-2">Duplicates refund 50 coins</p>
          </div>
        </div>

        {/* Right Columns: Inventory */}
        <div className="lg:col-span-2 glass p-6 rounded-3xl">
          <h2 className="text-xl font-bold mb-1 text-slate-100">Your Wardrobe</h2>
          <p className="text-xs text-slate-400 mb-6">Equip owned styles to change your snake's look in the arena.</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-2">
            
            {/* Default Skin (Always Available) */}
            <div className={`glass p-4 rounded-2xl flex flex-col justify-between items-center transition-all bg-slate-900/10 ${getCardBorder('Common', profile.equipped_skin === 'default')}`}>
              <div className="w-12 h-12 rounded-full mb-3 bg-indigo-500 flex items-center justify-center text-xl text-slate-950 font-bold border border-slate-600/40">
                🐍
              </div>
              <div className="text-center w-full">
                <span className="font-semibold text-sm text-slate-200 block truncate">Default Snake</span>
                <span className="text-[10px] text-slate-500 uppercase tracking-widest block mb-4">Standard</span>
              </div>
              
              {profile.equipped_skin === 'default' ? (
                <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full">Equipped</span>
              ) : (
                <button
                  onClick={() => handleEquip('default')}
                  className="btn btn-secondary w-full py-1 text-xs"
                >
                  Equip
                </button>
              )}
            </div>

            {/* Seeded Cosmetics */}
            {cosmetics.map((cosm) => {
              const isOwned = ownedIds.includes(cosm.id)
              const isEquipped = profile.equipped_skin === cosm.id

              return (
                <div
                  key={cosm.id}
                  className={`glass p-4 rounded-2xl flex flex-col justify-between items-center transition-all bg-slate-900/10 ${getCardBorder(cosm.rarity, isEquipped)} ${!isOwned ? 'opacity-40' : ''}`}
                >
                  <div
                    className="w-12 h-12 rounded-full mb-3 flex items-center justify-center text-xl text-slate-950 border border-slate-600/40 relative"
                    style={{ backgroundColor: cosm.color }}
                  >
                    🐍
                    {!isOwned && (
                      <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center text-xs">
                        🔒
                      </div>
                    )}
                  </div>

                  <div className="text-center w-full">
                    <span className="font-semibold text-sm text-slate-200 block truncate">{cosm.name}</span>
                    <span className={`text-[9px] uppercase tracking-widest inline-block px-2 py-0.5 rounded-full mt-1 mb-4 ${getRarityBadgeStyle(cosm.rarity)}`}>
                      {cosm.rarity}
                    </span>
                  </div>

                  {isOwned ? (
                    isEquipped ? (
                      <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full">Equipped</span>
                    ) : (
                      <button
                        onClick={() => handleEquip(cosm.id)}
                        className="btn btn-secondary w-full py-1 text-xs"
                      >
                        Equip
                      </button>
                    )
                  ) : (
                    <span className="text-[10px] text-slate-500 font-semibold py-1">Locked</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
