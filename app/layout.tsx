import type { Metadata } from 'next'
import { Outfit } from 'next/font/google'
import '@/app/globals.css'
import Navbar from '@/components/layout/Navbar'

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-sans',
})

export const metadata: Metadata = {
  title: 'Snake Battle Royale | Real-time Multiplayer Game',
  description: 'Play Snake Battle Royale in real-time with 2-4 players. Compete on the global leaderboard, collect power-ups, and survive to win!',
  keywords: 'snake, battle royale, multiplayer, game, real-time, nextjs, supabase',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${outfit.variable}`}>
      <body className="bg-animated min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
      </body>
    </html>
  )
}
