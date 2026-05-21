'use client'

import { use, useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { formatScore } from '@/lib/utils/formatScore'

interface Profile {
  id: string
  username: string
  display_name: string | null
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
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [profile, setProfile] = useState<Profile | null>(null)
  const [scores, setScores] = useState<UserScore[]>([])
  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState('')

  // Edit Mode
  const [editMode, setEditMode] = useState(false)
  const [newDisplayName, setNewDisplayName] = useState('')
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')

  // Avatar upload
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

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
      setNewDisplayName(profileData.display_name || profileData.username || '')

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

  // Get current user's email
  useEffect(() => {
    if (user && user.id === userId) {
      setUserEmail(user.email || '')
    }
  }, [user, userId])

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      setEditError('Invalid file type. Allowed: JPG, PNG, WebP, GIF')
      return
    }

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      setEditError('File too large. Maximum size is 2MB.')
      return
    }

    setEditError('')
    setAvatarFile(file)

    // Show local preview
    const reader = new FileReader()
    reader.onload = (ev) => {
      setAvatarPreview(ev.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveAvatarPreview = () => {
    setAvatarFile(null)
    setAvatarPreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setEditError('')
    setEditLoading(true)

    try {
      // 1. Upload avatar if a new file was selected
      if (avatarFile) {
        setUploadingAvatar(true)
        const formData = new FormData()
        formData.append('avatar', avatarFile)

        const uploadRes = await fetch('/api/profile/upload-avatar', {
          method: 'POST',
          body: formData,
        })

        const uploadData = await uploadRes.json()
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || 'Failed to upload avatar')
        }
        setUploadingAvatar(false)
      }

      // 2. Update display name
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: newDisplayName.trim(),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile')
      }

      // Refresh profile data to show updated avatar + display name
      await fetchProfileData()
      setAvatarFile(null)
      setAvatarPreview(null)
      setEditMode(false)
    } catch (err: any) {
      setEditError(err.message || 'An error occurred')
    } finally {
      setEditLoading(false)
      setUploadingAvatar(false)
    }
  }

  const isOwnProfile = user?.id === userId
  const winRate = profile?.total_games ? ((profile.total_wins / profile.total_games) * 100).toFixed(0) : '0'
  const displayAvatar = avatarPreview || profile?.avatar_url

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
        <div className="profile-avatar-large" style={{ position: 'relative' }}>
          {displayAvatar ? (
            <img src={displayAvatar} alt={profile?.username} />
          ) : (
            profile?.username[0].toUpperCase()
          )}
        </div>

        <div className="profile-info flex-1">
          <div className="flex items-center gap-4 flex-wrap">
            <div>
              <h1 className="profile-username-title">{profile?.display_name || profile?.username}</h1>
              <span className="text-sm text-slate-400">@{profile?.username}</span>
            </div>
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
          <h2 className="text-xl font-bold mb-6 text-indigo-300">Edit Profile Details</h2>
          <form onSubmit={handleUpdateProfile} className="flex flex-col gap-6 max-w-lg">
            {/* Avatar Upload */}
            <div className="form-group">
              <label>Profile Picture</label>
              <div className="flex items-center gap-6">
                <div
                  className="profile-avatar-edit-preview"
                  onClick={() => fileInputRef.current?.click()}
                  title="Click to change avatar"
                >
                  {displayAvatar ? (
                    <img src={displayAvatar} alt="Preview" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ fontSize: '2rem', fontWeight: 700, color: '#a5b4fc' }}>
                      {profile?.username[0].toUpperCase()}
                    </span>
                  )}
                  <div className="avatar-edit-overlay">
                    <span>📷</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-secondary btn-sm"
                  >
                    Choose Image
                  </button>
                  {avatarFile && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatarPreview}
                      className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      ✕ Remove selection
                    </button>
                  )}
                  <span className="text-[11px] text-slate-500">JPG, PNG, WebP, GIF · Max 2MB</span>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarSelect}
                style={{ display: 'none' }}
              />
            </div>

            {/* Display Name (editable) */}
            <div className="form-group">
              <label>Display Name</label>
              <input
                type="text"
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder="Your display name"
                maxLength={30}
                required
                className="form-input"
              />
              <span className="text-[11px] text-slate-500">This is shown publicly. 1-30 characters.</span>
            </div>

            {/* Username (read-only) */}
            <div className="form-group">
              <label>Username</label>
              <div className="form-input-readonly">
                @{profile?.username}
              </div>
              <span className="text-[11px] text-slate-500">Username cannot be changed.</span>
            </div>

            {/* Email (read-only) */}
            {isOwnProfile && userEmail && (
              <div className="form-group">
                <label>Email</label>
                <div className="form-input-readonly">
                  {userEmail}
                </div>
                <span className="text-[11px] text-slate-500">Email cannot be changed here.</span>
              </div>
            )}

            {editError && <p className="form-error">{editError}</p>}

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setEditMode(false)
                  handleRemoveAvatarPreview()
                  setEditError('')
                }}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={editLoading} className="btn btn-primary">
                {uploadingAvatar ? 'Uploading Avatar...' : editLoading ? 'Saving...' : 'Save Updates'}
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
