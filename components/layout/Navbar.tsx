'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'

export default function Navbar() {
  const pathname = usePathname()
  const { user, profile, loading, signOut } = useAuth()

  // Don't show navbar on game page
  if (pathname?.startsWith('/game/')) return null

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="navbar-brand">
          <span className="brand-icon">🐍</span>
          <span className="brand-text">Snake<span className="brand-accent">BR</span></span>
        </Link>

        <div className="navbar-links">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className={`nav-link ${pathname === '/dashboard' ? 'active' : ''}`}
              >
                Dashboard
              </Link>
              <Link
                href="/leaderboard"
                className={`nav-link ${pathname === '/leaderboard' ? 'active' : ''}`}
              >
                Leaderboard
              </Link>
              <div className="nav-user">
                <Link href={`/profile/${user.id}`} className="nav-avatar">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.username} className="avatar-img" />
                  ) : (
                    <div className="avatar-placeholder">
                      {profile?.username?.[0]?.toUpperCase() || '?'}
                    </div>
                  )}
                  <span className="nav-username">{profile?.username || 'Player'}</span>
                </Link>
                <button onClick={signOut} className="btn btn-ghost btn-sm">
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/leaderboard"
                className={`nav-link ${pathname === '/leaderboard' ? 'active' : ''}`}
              >
                Leaderboard
              </Link>
              <Link href="/auth/login" className="btn btn-primary btn-sm">
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
