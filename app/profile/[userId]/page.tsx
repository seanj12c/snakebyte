'use client'

import { use, useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { formatScore } from '@/lib/utils/formatScore'

interface Profile {
  id: string
  username: string
  avatar_url: string | null
  total_wins: number
  total_games: number
  best_score: number
  total_score: number
  created_at: string
}

interface UserScore {
  score: number
  food_eaten: number
  survival_time_seconds: number
  is_winner: boolean
  created_at: string
}

export default function ProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = use(params)
  const { user, profile: myProfile, loading: authLoading } = useAuth()
  const router = useRouter()

  const [profile, setProfile] = useState<Profile | null>(null)
  const [scores, setScores] = useState<UserScore[]>([])
  const [loading, setLoading] = useState(true)

  // Edit Mode
  const [editMode, setEditMode] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newAvatarUrl, setNewAvatarUrl] = useState('')
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')

  const fetchProfileData = useCallback(async () => {
    try {
      const supabase = createClient()
      
      // Fetch profile
      const { data: profileData, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (profileErr || !profileData) {
        throw new Error('Profile not found')
      }
      setProfile(profileData)
      setNewUsername(profileData.username)
      setNewAvatarUrl(profileData.avatar_url || '')

      // Fetch last 10 games
      const { data: scoresData } = await supabase
        .from('scores')
        .select('score, food_eaten, survival_time_seconds, is_winner, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10)

      setScores(scoresData || [])
    } catch (err) {
      console.error(err)
      router.push('/dashboard')
    } finally {
      setLoading(false)
    }
  }, [userId, router])

  useEffect(() => {
    fetchProfileData()
  }, [fetchProfileData])

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setEditError('')
    setEditLoading(true)

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(newUsername)) {
      setEditError('Username must be 3-20 characters, alphanumeric and underscores only')
      setEditLoading(false)
      return
    }

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newUsername,
          avatarUrl: newAvatarUrl || null,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile')
      }

      setProfile(data)
      setEditMode(false)
    } catch (err: any) {
      setEditError(err.message || 'An error occurred')
    } finally {
      setEditLoading(false)
    }
  }

  const isOwnProfile = user?.id === userId
  const winRate = profile?.total_games ? ((profile.total_wins / profile.total_games) * 100).toFixed(0) : '0'

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="text-xl font-semibold text-slate-300 animate-pulse">Loading Profile...</div>
      </div>
    )
  }

  return (
    <div className="profile-container">
      {/* Profile Info Card */}
      <div className="glass profile-card">
        <div className="profile-avatar-large">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.username} />
          ) : (
            profile?.username[0].toUpperCase()
          )}
        </div>

        <div className="profile-info flex-1">
          <div className="flex items-center gap-4 flex-wrap">
            <h1 className="profile-username-title">{profile?.username}</h1>
            {isOwnProfile && !editMode && (
              <button onClick={() => setEditMode(true)} className="btn btn-secondary btn-sm">
                ✏️ Edit Profile
              </button>
            )}
          </div>
          <span className="profile-joined">
            Member since: {profile ? new Date(profile.created_at).toLocaleDateString() : ''}
          </span>
        </div>
      </div>

      {/* Edit Profile Panel */}
      {editMode && (
        <div className="glass p-6 rounded-2xl">
          <h2 className="text-xl font-bold mb-4 text-indigo-300">Edit Profile Details</h2>
          <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4 max-w-md">
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="New username"
                maxLength={20}
                required
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label>Avatar URL (Image link)</label>
              <input
                type="url"
                value={newAvatarUrl}
                onChange={(e) => setNewAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="form-input"
              />
            </div>

            {editError && <p className="form-error">{editError}</p>}

            <div className="flex gap-4">
              <button type="button" onClick={() => setEditMode(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={editLoading} className="btn btn-primary">
                {editLoading ? 'Saving...' : 'Save Updates'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stats Summary Grid */}
      <div className="glass p-8 rounded-2xl">
        <h3 className="font-bold text-lg mb-6 text-indigo-300">Player Stats</h3>
        <div className="profile-stats-grid">
          <div className="stat-card">
            <span className="stat-val">{profile?.total_wins || 0}</span>
            <span className="stat-label">Total Wins 🏆</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{profile?.total_games || 0}</span>
            <span className="stat-label">Games Played 🎮</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{winRate}%</span>
            <span className="stat-label">Win Rate 📈</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{profile?.best_score || 0}</span>
            <span className="stat-label">Personal Best ⭐</span>
          </div>
        </div>
      </div>

      {/* Recent Match History */}
      <div className="glass p-6 rounded-2xl">
        <h3 className="font-bold text-lg mb-6 text-indigo-300">Recent Games (Last 10)</h3>
        <div className="leaderboard-table">
          <div className="score-header-row !grid-cols-4">
            <span>Result</span>
            <span>Score</span>
            <span>Food Eaten</span>
            <span>Date</span>
          </div>
          {scores.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No matches played yet.</div>
          ) : (
            scores.map((score, idx) => (
              <div key={idx} className="score-row !grid-cols-4 bg-slate-900/20 mb-2">
                <span className={score.is_winner ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                  {score.is_winner ? '🏆 Victory' : '💀 Defeat'}
                </span>
                <span className="font-semibold text-slate-200">{formatScore(score.score)}</span>
                <span className="text-slate-300">{score.food_eaten}</span>
                <span className="text-slate-400 text-sm">
                  {new Date(score.created_at).toLocaleDateString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
