'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatScore } from '@/lib/utils/formatScore'

interface ScoreRecord {
  score: number
  food_eaten: number
  created_at: string
  profile: {
    username: string
    avatar_url: string | null
  }
}

interface ProfileRecord {
  id: string
  username: string
  avatar_url: string | null
  total_wins: number
  total_games: number
}

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState<'alltime' | 'weekly' | 'wins'>('alltime')
  const [scores, setScores] = useState<ScoreRecord[]>([])
  const [profiles, setProfiles] = useState<ProfileRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true)
      const supabase = createClient()

      if (activeTab === 'wins') {
        const { data } = await supabase
          .from('profiles')
          .select('id, username, avatar_url, total_wins, total_games')
          .order('total_wins', { ascending: false })
          .limit(50)

        setProfiles(data || [])
      } else {
        let query = supabase
          .from('scores')
          .select(`
            score,
            food_eaten,
            created_at,
            profile:profiles(username, avatar_url)
          `)
          .order('score', { ascending: false })
          .limit(50)

        if (activeTab === 'weekly') {
          const oneWeekAgo = new Date()
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
          query = query.gte('created_at', oneWeekAgo.toISOString())
        }

        const { data } = await query
        setScores((data as unknown as ScoreRecord[]) || [])
      }
      setLoading(false)
    }

    fetchLeaderboard()
  }, [activeTab])

  return (
    <div className="leaderboard-container">
      <h1 className="leaderboard-title">Global Leaderboards</h1>

      <div className="tabs">
        <button
          onClick={() => setActiveTab('alltime')}
          className={`tab ${activeTab === 'alltime' ? 'active' : ''}`}
        >
          All-Time Scores
        </button>
        <button
          onClick={() => setActiveTab('weekly')}
          className={`tab ${activeTab === 'weekly' ? 'active' : ''}`}
        >
          Weekly Top
        </button>
        <button
          onClick={() => setActiveTab('wins')}
          className={`tab ${activeTab === 'wins' ? 'active' : ''}`}
        >
          Most Wins
        </button>
      </div>

      <div className="glass rounded-2xl overflow-hidden p-4">
        {loading ? (
          <div className="text-center py-12 text-slate-500 animate-pulse">
            Fetching standings...
          </div>
        ) : activeTab === 'wins' ? (
          /* Wins Leaderboard */
          <div className="leaderboard-table">
            <div className="leaderboard-header-row">
              <span>Rank</span>
              <span>Avatar</span>
              <span>Username</span>
              <span>Wins 🏆</span>
            </div>
            {profiles.length === 0 ? (
              <div className="text-center py-12 text-slate-400">No win statistics recorded yet.</div>
            ) : (
              profiles.map((p, idx) => (
                <div key={p.id} className="leaderboard-row bg-slate-900/20 border border-slate-950/40 mb-2">
                  <span className="font-bold text-slate-400">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                  </span>
                  <div className="leaderboard-avatar-col">
                    <div className="leaderboard-avatar">
                      {p.avatar_url ? (
                        <img src={p.avatar_url} alt={p.username} />
                      ) : (
                        p.username[0].toUpperCase()
                      )}
                    </div>
                  </div>
                  <span className="font-semibold text-slate-200">{p.username}</span>
                  <span className="font-bold text-indigo-400">{p.total_wins} <span className="text-xs text-slate-500 font-normal">({p.total_games} games)</span></span>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Scores Leaderboard */
          <div className="leaderboard-table">
            <div className="leaderboard-header-row">
              <span>Rank</span>
              <span>Avatar</span>
              <span>Username</span>
              <span>Score ⭐</span>
            </div>
            {scores.length === 0 ? (
              <div className="text-center py-12 text-slate-400">No high scores found in this period.</div>
            ) : (
              scores.map((s, idx) => (
                <div key={idx} className="leaderboard-row bg-slate-900/20 border border-slate-950/40 mb-2">
                  <span className="font-bold text-slate-400">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                  </span>
                  <div className="leaderboard-avatar-col">
                    <div className="leaderboard-avatar">
                      {s.profile?.avatar_url ? (
                        <img src={s.profile.avatar_url} alt={s.profile?.username} />
                      ) : (
                        s.profile?.username?.[0]?.toUpperCase() || '?'
                      )}
                    </div>
                  </div>
                  <span className="font-semibold text-slate-200">{s.profile?.username || 'Player'}</span>
                  <span className="font-bold text-indigo-400">{formatScore(s.score)}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
