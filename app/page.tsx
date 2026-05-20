import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export default async function LandingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-6 py-12 text-center max-w-4xl mx-auto">
      {/* Snake decoration */}
      <div className="text-6xl md:text-8xl mb-8 animate-bounce">
        🐍
      </div>

      <h1 className="text-4xl md:text-7xl font-extrabold tracking-tight mb-6">
        Snake<span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">BYTE</span>
      </h1>

      <p className="text-lg md:text-xl text-slate-300 max-w-2xl mb-10 leading-relaxed">
        The classic arcade game reborn as a real-time multiplayer arena. 
        Compete with 2-4 players, collect powerful upgrades, trap your opponents, and survive to claim ultimate victory.
      </p>

      <div className="flex flex-wrap gap-4 justify-center mb-16">
        {user ? (
          <Link href="/dashboard" className="btn btn-primary px-8 py-4 text-lg">
            Enter Dashboard ➔
          </Link>
        ) : (
          <>
            <Link href="/auth/login" className="btn btn-primary px-8 py-4 text-lg">
              Play Now (Sign In)
            </Link>
            <Link href="/auth/signup" className="btn btn-secondary px-8 py-4 text-lg">
              Create Account
            </Link>
          </>
        )}
        <Link href="/leaderboard" className="btn btn-ghost px-8 py-4 text-lg border border-slate-700 hover:border-slate-500">
          Leaderboard 🏆
        </Link>
      </div>

      {/* Feature cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left mb-12">
        <div className="glass p-6 rounded-2xl flex flex-col gap-3">
          <div className="text-3xl">⚡</div>
          <h3 className="font-bold text-lg text-indigo-300">Real-time Multiplayer</h3>
          <p className="text-slate-400 text-sm">
            Powered by Supabase Realtime for instant input broadcasting and authoritative host state sync.
          </p>
        </div>

        <div className="glass p-6 rounded-2xl flex flex-col gap-3">
          <div className="text-3xl">⭐</div>
          <h3 className="font-bold text-lg text-purple-300">Epic Power-Ups</h3>
          <p className="text-slate-400 text-sm">
            Collect Speed Boosts, Shields, Score Multipliers, Shrink elements, and pass through segments with Ghost mode.
          </p>
        </div>

        <div className="glass p-6 rounded-2xl flex flex-col gap-3">
          <div className="text-3xl">🏆</div>
          <h3 className="font-bold text-lg text-pink-300">Global Leaderboard</h3>
          <p className="text-slate-400 text-sm">
            Earn high scores, secure wins, track profile statistics, and climb to the top rank worldwide.
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-slate-500 text-xs py-4 border-t border-slate-900/60 w-full text-center">
        Made by <a href="https://seanjimwell.vercel.app" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 font-semibold hover:underline">Sean Jimwell</a> with ❤️
      </footer>
    </div>
  )
}
