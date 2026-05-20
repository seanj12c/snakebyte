# 🐍 Snake Battle Royale — Full Game Plan

> **Stack:** Next.js 14 (App Router) · Tailwind CSS · Supabase Auth · Supabase Postgres · Supabase Realtime · Vercel

---

## 📋 Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Why](#2-tech-stack--why)
3. [Folder Structure](#3-folder-structure)
4. [Database Schema](#4-database-schema)
5. [Supabase Setup](#5-supabase-setup)
6. [Authentication System](#6-authentication-system)
7. [Game Engine](#7-game-engine)
8. [Multiplayer & Realtime System](#8-multiplayer--realtime-system)
9. [Room / Lobby System](#9-room--lobby-system)
10. [Pages & UI Breakdown](#10-pages--ui-breakdown)
11. [API Routes](#11-api-routes)
12. [Game Logic Deep Dive](#12-game-logic-deep-dive)
13. [Scoring & Leaderboard System](#13-scoring--leaderboard-system)
14. [Power-Up System](#14-power-up-system)
15. [Sound & Visual Effects](#15-sound--visual-effects)
16. [Mobile Support](#16-mobile-support)
17. [Environment Variables](#17-environment-variables)
18. [Deployment (Vercel)](#18-deployment-vercel)
19. [Development Phases](#19-development-phases)
20. [File-by-File Breakdown](#20-file-by-file-breakdown)

---

## 1. Project Overview

**Snake Battle Royale** is a real-time multiplayer browser game where 2–4 players compete on a shared grid. Each player controls a snake. The last snake alive wins. Players can create or join rooms, invite friends, and compete on a global leaderboard.

### Core Features
- Real-time multiplayer (2–4 players per room)
- Auth (sign up, login, Google OAuth)
- Public rooms + private rooms with invite codes
- Global leaderboard with top scores
- Player profiles with stats (wins, games played, best score)
- Power-ups on the grid (speed boost, shield, score multiplier)
- Mobile touch support (swipe controls)
- Sound effects and animations
- Spectator mode (watch an ongoing game)
- In-game chat per room

---

## 2. Tech Stack & Why

| Layer | Technology | Reason |
|---|---|---|
| Framework | Next.js 14 App Router | Server components, API routes, SSR, file-based routing |
| Styling | Tailwind CSS | Utility-first, fast to build, responsive |
| Auth | Supabase Auth | Built-in, supports email + Google OAuth, session management |
| Database | Supabase Postgres | Serverless Postgres, free tier, Row Level Security |
| Realtime | Supabase Realtime (Broadcast + Presence) | Low-latency real-time events, no extra service needed |
| ORM | Supabase JS Client (`@supabase/supabase-js`) | Direct SDK, no need for Prisma with Supabase |
| Deploy | Vercel | Free tier, zero-config Next.js deployment |
| Canvas | HTML5 Canvas API | Best for 60fps game rendering in browser |
| Animation | Framer Motion | UI animations (lobby transitions, score popups) |
| Sound | Howler.js | Cross-browser audio for game sounds |

---

## 3. Folder Structure

```
snake-battle-royale/
├── app/
│   ├── layout.tsx                  # Root layout, font loading, providers
│   ├── page.tsx                    # Landing/home page
│   ├── globals.css                 # Global styles + Tailwind imports
│   │
│   ├── auth/
│   │   ├── login/
│   │   │   └── page.tsx            # Login page
│   │   ├── signup/
│   │   │   └── page.tsx            # Sign up page
│   │   └── callback/
│   │       └── route.ts            # OAuth callback handler
│   │
│   ├── dashboard/
│   │   └── page.tsx                # Authenticated home (create/join room)
│   │
│   ├── lobby/
│   │   └── [roomId]/
│   │       └── page.tsx            # Waiting room before game starts
│   │
│   ├── game/
│   │   └── [roomId]/
│   │       └── page.tsx            # Live game page
│   │
│   ├── leaderboard/
│   │   └── page.tsx                # Global leaderboard
│   │
│   ├── profile/
│   │   └── [userId]/
│   │       └── page.tsx            # User profile + stats
│   │
│   └── api/
│       ├── rooms/
│       │   ├── route.ts            # GET list rooms / POST create room
│       │   └── [roomId]/
│       │       ├── route.ts        # GET room details / DELETE room
│       │       └── join/
│       │           └── route.ts    # POST join room
│       ├── scores/
│       │   └── route.ts            # POST save score
│       └── profile/
│           └── route.ts            # GET/PUT profile
│
├── components/
│   ├── ui/                         # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Avatar.tsx
│   │   ├── Badge.tsx
│   │   └── Tooltip.tsx
│   │
│   ├── auth/
│   │   ├── LoginForm.tsx           # Email/password login form
│   │   ├── SignupForm.tsx          # Registration form
│   │   └── GoogleAuthButton.tsx    # Google OAuth button
│   │
│   ├── game/
│   │   ├── GameCanvas.tsx          # Main HTML5 canvas game renderer
│   │   ├── GameHUD.tsx             # In-game heads-up display (scores, lives)
│   │   ├── GameOverModal.tsx       # End-game results screen
│   │   ├── PlayerList.tsx          # Sidebar list of players + status
│   │   ├── PowerUpIndicator.tsx    # Shows active power-up on player
│   │   ├── CountdownTimer.tsx      # 3-2-1-GO countdown before game starts
│   │   └── MobileControls.tsx      # Touch D-pad for mobile
│   │
│   ├── lobby/
│   │   ├── LobbyRoom.tsx           # Full lobby UI
│   │   ├── PlayerSlot.tsx          # Individual player slot (filled/empty)
│   │   ├── RoomSettings.tsx        # Host can set grid size, speed, max players
│   │   ├── InviteCode.tsx          # Displays + copies invite code
│   │   └── ChatBox.tsx             # Pre-game + in-game chat
│   │
│   ├── leaderboard/
│   │   ├── LeaderboardTable.tsx    # Top scores table
│   │   └── LeaderboardRow.tsx      # Individual row with rank, name, score
│   │
│   ├── dashboard/
│   │   ├── RoomList.tsx            # List of available public rooms
│   │   ├── CreateRoomModal.tsx     # Modal to create a new room
│   │   └── JoinRoomModal.tsx       # Modal to join via invite code
│   │
│   └── layout/
│       ├── Navbar.tsx              # Top navigation bar
│       ├── Footer.tsx              # Footer links
│       └── AuthGuard.tsx           # Wraps protected pages
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser Supabase client (singleton)
│   │   ├── server.ts               # Server-side Supabase client (cookies)
│   │   └── middleware.ts           # Auth middleware for route protection
│   │
│   ├── game/
│   │   ├── engine.ts               # Core game loop, state management
│   │   ├── snake.ts                # Snake class (position, direction, grow)
│   │   ├── grid.ts                 # Grid utilities (collision, bounds)
│   │   ├── food.ts                 # Food spawning logic
│   │   ├── powerups.ts             # Power-up types and effects
│   │   └── constants.ts            # Grid size, speeds, colors, directions
│   │
│   ├── realtime/
│   │   ├── gameChannel.ts          # Supabase channel setup for game room
│   │   ├── broadcast.ts            # Broadcast helper functions
│   │   └── presence.ts             # Presence tracking (who's online)
│   │
│   └── utils/
│       ├── generateRoomCode.ts     # Random 6-char invite code generator
│       ├── formatScore.ts          # Score formatting (1000 → 1K)
│       └── getPlayerColor.ts       # Assign unique color per player slot
│
├── hooks/
│   ├── useGame.ts                  # Game state hook (main game logic)
│   ├── useGameChannel.ts           # Realtime channel subscription hook
│   ├── useKeyboard.ts              # Keyboard input handler hook
│   ├── useSwipe.ts                 # Mobile swipe gesture hook
│   ├── useAuth.ts                  # Auth state + user session hook
│   ├── useRoom.ts                  # Room data + player list hook
│   └── useLeaderboard.ts           # Leaderboard data fetching hook
│
├── types/
│   ├── game.ts                     # Game-related TypeScript types
│   ├── room.ts                     # Room + player TypeScript types
│   ├── user.ts                     # User + profile TypeScript types
│   └── supabase.ts                 # Supabase generated database types
│
├── public/
│   ├── sounds/
│   │   ├── eat.mp3                 # Food eaten sound
│   │   ├── die.mp3                 # Snake death sound
│   │   ├── powerup.mp3             # Power-up collected sound
│   │   ├── win.mp3                 # Winner sound
│   │   └── countdown.mp3           # 3-2-1 countdown beep
│   ├── favicon.ico
│   └── og-image.png                # Open Graph social preview image
│
├── middleware.ts                   # Next.js middleware (auth route protection)
├── next.config.ts                  # Next.js configuration
├── tailwind.config.ts              # Tailwind config + custom colors
├── tsconfig.json                   # TypeScript config
├── .env.local                      # Environment variables (never commit)
└── package.json
```

---

## 4. Database Schema

All tables live in Supabase Postgres. Run these SQL migrations in the Supabase SQL editor.

### Table: `profiles`
Extends Supabase's built-in `auth.users` table with game-specific data.

```sql
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique not null,
  avatar_url text,
  total_wins integer default 0,
  total_games integer default 0,
  best_score integer default 0,
  total_score bigint default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;

-- Allow users to read all profiles (for leaderboard)
create policy "Profiles are publicly readable"
  on public.profiles for select using (true);

-- Allow users to update only their own profile
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on user signup
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

### Table: `rooms`
Stores game room metadata.

```sql
create table public.rooms (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,             -- 6-char invite code e.g. "XK92BT"
  name text not null,
  host_id uuid references public.profiles(id) on delete cascade,
  status text default 'waiting'          -- 'waiting' | 'starting' | 'in_progress' | 'finished'
    check (status in ('waiting', 'starting', 'in_progress', 'finished')),
  max_players integer default 4
    check (max_players between 2 and 4),
  is_private boolean default false,
  grid_size integer default 20           -- 20x20 grid
    check (grid_size in (15, 20, 25, 30)),
  game_speed text default 'normal'       -- affects tick rate
    check (game_speed in ('slow', 'normal', 'fast')),
  winner_id uuid references public.profiles(id),
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz default now()
);

alter table public.rooms enable row level security;

-- Public rooms are readable by all authenticated users
create policy "Public rooms are readable"
  on public.rooms for select
  using (auth.role() = 'authenticated' and (is_private = false or host_id = auth.uid()));

-- Only authenticated users can create rooms
create policy "Authenticated users can create rooms"
  on public.rooms for insert
  with check (auth.role() = 'authenticated');

-- Only host can update room
create policy "Host can update room"
  on public.rooms for update
  using (auth.uid() = host_id);
```

### Table: `room_players`
Join table tracking which users are in which room.

```sql
create table public.room_players (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.rooms(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  slot integer not null                  -- 1, 2, 3, or 4 (determines snake color)
    check (slot between 1 and 4),
  is_ready boolean default false,
  is_alive boolean default true,
  score integer default 0,
  joined_at timestamptz default now(),
  unique(room_id, user_id),
  unique(room_id, slot)
);

alter table public.room_players enable row level security;

create policy "Room players readable by room members"
  on public.room_players for select
  using (auth.role() = 'authenticated');

create policy "Users can join rooms"
  on public.room_players for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own record"
  on public.room_players for update
  using (auth.uid() = user_id);
```

### Table: `scores`
Persistent score records per game.

```sql
create table public.scores (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  room_id uuid references public.rooms(id) on delete set null,
  score integer not null,
  food_eaten integer default 0,
  survival_time_seconds integer default 0,
  is_winner boolean default false,
  created_at timestamptz default now()
);

alter table public.scores enable row level security;

create policy "Scores are publicly readable"
  on public.scores for select using (true);

create policy "Users can insert own scores"
  on public.scores for insert
  with check (auth.uid() = user_id);
```

### Indexes for Performance

```sql
create index on public.rooms (status) where status = 'waiting';
create index on public.rooms (code);
create index on public.room_players (room_id);
create index on public.scores (user_id);
create index on public.scores (score desc);
create index on public.profiles (best_score desc);
```

---

## 5. Supabase Setup

### Step-by-Step

1. Go to [supabase.com](https://supabase.com) → create a new project
2. Wait for project to provision (~2 minutes)
3. Go to **SQL Editor** → run all migration SQL from Section 4 above
4. Go to **Authentication → Providers**:
   - Enable **Email** (turn off "Confirm email" for easier dev)
   - Enable **Google** (add Google OAuth credentials)
5. Go to **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (dev) / `https://your-vercel-url.vercel.app` (prod)
   - Redirect URLs: add both
6. Go to **Project Settings → API**:
   - Copy `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - Copy `anon public key` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
7. Go to **Realtime** → enable it for the `rooms` and `room_players` tables

---

## 6. Authentication System

### How It Works

Supabase Auth handles everything. We use:
- **Email + Password** for standard signup/login
- **Google OAuth** for one-click login
- **Session cookies** via `@supabase/ssr` for server components

### Key Files

**`lib/supabase/client.ts`** — Browser client (used in Client Components)
```typescript
import { createBrowserClient } from '@supabase/ssr'

export const createClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
```

**`lib/supabase/server.ts`** — Server client (used in Server Components & API routes)
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export const createClient = () => {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: (c) => c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } }
  )
}
```

**`middleware.ts`** — Protects routes, refreshes session
```typescript
// Protects: /dashboard, /lobby, /game, /profile
// Redirects unauthenticated users to /auth/login
```

### Auth Flow
```
User visits /dashboard
       ↓
middleware.ts checks session cookie
       ↓
No session → redirect to /auth/login
Session valid → allow through
       ↓
User logs in → Supabase sets session cookie
       ↓
Redirect to /dashboard
```

### Google OAuth Flow
```
Click "Sign in with Google"
       ↓
supabase.auth.signInWithOAuth({ provider: 'google' })
       ↓
Redirect to Google consent screen
       ↓
Google redirects to /auth/callback?code=...
       ↓
/auth/callback/route.ts exchanges code for session
       ↓
Redirect to /dashboard
```

---

## 7. Game Engine

The game logic runs entirely client-side using a `useGame` hook and renders on an HTML5 Canvas.

### Game State Object

```typescript
// types/game.ts
interface GameState {
  status: 'idle' | 'countdown' | 'playing' | 'paused' | 'finished'
  tick: number                        // Increments every game loop tick
  grid: GridCell[][]                  // 2D array of the board
  snakes: Snake[]                     // All snakes (including dead ones)
  food: FoodItem[]                    // All food items on board
  powerUps: PowerUpItem[]             // All active power-ups on board
  winner: Snake | null
  countdown: number                   // 3, 2, 1, 0
}

interface Snake {
  id: string                          // = user_id
  username: string
  color: string                       // Hex color assigned by slot
  segments: Position[]                // Array of {x, y} — head is [0]
  direction: Direction                // 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'
  nextDirection: Direction            // Buffered next direction
  isAlive: boolean
  score: number
  foodEaten: number
  activeEffect: PowerUpEffect | null  // Current power-up effect
  effectExpiresAt: number | null      // Tick when effect expires
}

interface Position {
  x: number   // Column (0 to gridSize-1)
  y: number   // Row (0 to gridSize-1)
}

interface FoodItem {
  position: Position
  value: number     // Points this food is worth (1 = normal, 3 = golden)
  type: 'normal' | 'golden' | 'cursed'
}
```

### Game Loop

The game runs at a configurable tick rate (speed setting):

| Speed | Tick Interval | Pixels/sec |
|---|---|---|
| Slow | 200ms | ~5 cells/sec |
| Normal | 150ms | ~6.7 cells/sec |
| Fast | 100ms | ~10 cells/sec |

```
setInterval(() => {
  processInputs()        // Apply buffered direction changes
  moveSnakes()           // Advance each snake 1 cell
  checkCollisions()      // Wall, self, other snake collisions
  checkFoodEating()      // Did any snake eat food?
  checkPowerUpPickup()   // Did any snake pick up a power-up?
  spawnFood()            // Spawn food if below threshold
  spawnPowerUps()        // Random chance to spawn power-up
  tickEffects()          // Expire power-up effects
  checkWinCondition()    // Is only 1 snake alive?
  broadcastState()       // Send state to Supabase Realtime
  renderFrame()          // Draw on canvas
}, tickInterval)
```

### Canvas Rendering

The canvas is divided into a grid. Each cell is `canvasSize / gridSize` pixels.

```
Canvas: 600x600px, Grid: 20x20
Cell size: 600 / 20 = 30px per cell

Drawing order (back to front):
1. Background (dark grid)
2. Grid lines (subtle)
3. Food items
4. Power-up items
5. Each snake's body segments
6. Each snake's head (with eyes)
7. Death effects (if any)
8. Score pop-ups (floating +10 text)
```

---

## 8. Multiplayer & Realtime System

### Architecture Decision

**The host's browser is the authoritative game server.** The host runs the game loop, calculates all physics, and broadcasts the full game state to all players every tick. This avoids the need for a dedicated server.

```
Host Browser                    Other Players
    │                               │
    ├── Runs game loop              ├── Sends only: direction input
    ├── Calculates physics          ├── Receives: full game state
    ├── Resolves collisions         ├── Renders: canvas from state
    └── Broadcasts state ──────────►└── (no game logic here)
```

### Supabase Realtime Channels

Each game room gets its own channel: `game:${roomId}`

#### Events Broadcast

| Event | Sender | Payload | When |
|---|---|---|---|
| `game:state` | Host | Full `GameState` | Every tick |
| `game:input` | Any player | `{ userId, direction }` | On keypress |
| `game:start` | Host | `{ countdown: 3 }` | When host clicks Start |
| `game:end` | Host | `{ winner, scores[] }` | When game finishes |
| `chat:message` | Any player | `{ userId, text, timestamp }` | On chat send |

#### Presence Events (Built-in)

Supabase Presence automatically tracks:
- Who joined the channel (player connected)
- Who left the channel (player disconnected)
- Custom metadata: `{ userId, username, isReady, slot }`

### `lib/realtime/gameChannel.ts`

```typescript
// Subscribe to game channel
const channel = supabase.channel(`game:${roomId}`, {
  config: { broadcast: { self: true } }
})

// Subscribe to game state (non-host players)
channel.on('broadcast', { event: 'game:state' }, ({ payload }) => {
  setGameState(payload)
})

// Subscribe to player inputs (host only)
channel.on('broadcast', { event: 'game:input' }, ({ payload }) => {
  applyPlayerInput(payload.userId, payload.direction)
})

// Track presence
channel.on('presence', { event: 'sync' }, () => {
  const state = channel.presenceState()
  updatePlayerList(state)
})

await channel.subscribe(async (status) => {
  if (status === 'SUBSCRIBED') {
    await channel.track({ userId, username, isReady: false, slot })
  }
})
```

### Handling Disconnections

If a player disconnects mid-game:
1. Presence event fires: player left
2. Host marks their snake as dead (`isAlive = false`)
3. Broadcast updated state
4. If only 1 player remains → game over, that player wins

---

## 9. Room / Lobby System

### Creating a Room

1. Authenticated user clicks "Create Room" on dashboard
2. `POST /api/rooms` creates a `rooms` row with a generated 6-char code
3. Creator is inserted into `room_players` with `slot = 1`
4. Redirect to `/lobby/${roomId}`

### Joining a Room

**Via public room list:**
1. User clicks on a room from the public list
2. `POST /api/rooms/${roomId}/join` checks room isn't full and status is `waiting`
3. User inserted into `room_players` with next available slot
4. Redirect to `/lobby/${roomId}`

**Via invite code:**
1. User enters 6-char code in "Join by Code" modal
2. API looks up room by `code` column
3. Same join flow as above

### Lobby State Machine

```
'waiting'
   │
   ├── Players join/leave (realtime presence)
   ├── Players click "Ready" → room_players.is_ready = true
   │
   ▼
'starting' ← Host clicks "Start" (only when ≥2 players are ready)
   │
   ├── Host broadcasts game:start event
   ├── 3-2-1 countdown shown to all players
   │
   ▼
'in_progress' ← Countdown hits 0
   │
   ├── Game loop starts on host
   ├── Players redirected to /game/${roomId}
   │
   ▼
'finished' ← All snakes except 1 are dead
   │
   ├── Scores saved to DB
   ├── Profiles updated (wins, games played, best score)
   └── Game over screen shown
```

### Room Settings (Host Only)

| Setting | Options | Default |
|---|---|---|
| Max Players | 2, 3, 4 | 4 |
| Grid Size | 15×15, 20×20, 25×25, 30×30 | 20×20 |
| Game Speed | Slow, Normal, Fast | Normal |
| Private Room | Toggle | Off |

---

## 10. Pages & UI Breakdown

### `/` — Landing Page

- Hero section: animated snake demo in background
- "Play Now" button (→ login or dashboard)
- Feature highlights: Multiplayer, Leaderboard, Power-ups
- Screenshots / preview
- Footer with links

### `/auth/login` — Login Page

- Email + password form
- "Sign in with Google" button
- Link to `/auth/signup`
- Error handling (wrong password, user not found)

### `/auth/signup` — Sign Up Page

- Username field (must be unique, 3–20 chars, alphanumeric + underscores)
- Email field
- Password field (min 8 chars)
- Confirm password field
- "Sign up with Google" button

### `/dashboard` — Authenticated Home

- Greeting: "Welcome back, {username}!"
- Quick stats: Total wins, Games played, Best score
- Two big buttons: **Create Room** / **Join by Code**
- Public rooms list (filtered to `status = 'waiting'`)
  - Each row shows: room name, host name, player count, speed setting, Join button
- Active games (rooms with `status = 'in_progress'`) with "Spectate" button

### `/lobby/[roomId]` — Waiting Room

- Room name + invite code (click to copy)
- 4 player slots:
  - Filled: shows avatar, username, ready status (green checkmark)
  - Empty: shows "Waiting for player..."
- Room settings panel (host can edit, others read-only)
- "Ready" button (toggle) for each player
- "Start Game" button (host only, disabled until ≥2 players ready)
- Leave Room button
- Chat box (bottom right)

### `/game/[roomId]` — Live Game

**Layout:**
```
┌─────────────────────────────────────────────────────┐
│  PLAYER 1: 120pts 🟢  PLAYER 2: 85pts 🔴  (HUD top) │
├──────────────────────────┬──────────────────────────┤
│                          │  PLAYERS                 │
│                          │  🟢 Player1 - ALIVE 120  │
│   GAME CANVAS (square)   │  🔴 Player2 - ALIVE  85  │
│                          │  🔵 Player3 - DEAD   40  │
│                          │  🟡 Player4 - ALIVE  95  │
│                          ├──────────────────────────┤
│                          │  CHAT                    │
└──────────────────────────┴──────────────────────────┘
│  [↑][←][↓][→]  (mobile only)                       │
└─────────────────────────────────────────────────────┘
```

- Canvas renders the game in real-time
- HUD shows all players' live scores
- Player sidebar shows who's alive/dead
- Chat box for in-game chat
- When you die: your snake grays out, you become a spectator
- Countdown overlay (3-2-1-GO!) before game starts

### `/game/[roomId]` — Game Over Screen (Modal overlay)

- 🏆 Winner announced with animation
- Score table: all players ranked by score
- Stats: Food eaten, Survival time
- Buttons: "Play Again" (new lobby) / "Back to Dashboard"

### `/leaderboard` — Global Leaderboard

Tabs:
- **All Time** — highest single-game scores ever
- **Weekly** — top scores this week
- **Most Wins** — users with most wins

Table columns: Rank, Avatar, Username, Score, Date, Room

### `/profile/[userId]` — User Profile

- Avatar, username, join date
- Stats card: Wins, Games Played, Win Rate, Best Score, Total Score
- Recent games history (last 10 games with score, result, date)
- Edit profile button (own profile only) — change username, avatar

---

## 11. API Routes

### `GET /api/rooms`
Returns list of public waiting rooms.

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Room Name",
    "code": "XK92BT",
    "host": { "id": "uuid", "username": "player1" },
    "playerCount": 2,
    "maxPlayers": 4,
    "gameSpeed": "normal",
    "gridSize": 20,
    "status": "waiting"
  }
]
```

### `POST /api/rooms`
Creates a new room. Body: `{ name, maxPlayers, gridSize, gameSpeed, isPrivate }`

**Response:** `{ roomId, code }`

### `POST /api/rooms/[roomId]/join`
Joins a room by roomId. No body needed (user from session).

**Checks:**
- Room exists and status is `waiting`
- Room is not full
- User not already in room

### `POST /api/scores`
Saves a game score after game ends. Body: `{ roomId, score, foodEaten, survivalTime, isWinner }`

**Side effects:**
- Inserts into `scores` table
- Updates `profiles`: `total_games++`, `total_score += score`, `best_score = max(best_score, score)`, `total_wins++` if winner

### `GET /api/profile`
Returns current user's profile.

### `PUT /api/profile`
Updates username or avatar. Body: `{ username?, avatarUrl? }`

---

## 12. Game Logic Deep Dive

### Movement

Each snake has a `direction` (current) and `nextDirection` (buffered from input). On each tick:

```typescript
// Apply buffered direction (prevent 180-degree reversal)
if (!isOppositeDirection(snake.direction, snake.nextDirection)) {
  snake.direction = snake.nextDirection
}

// Calculate new head position
const newHead = getNextPosition(snake.segments[0], snake.direction)

// Add new head to front
snake.segments.unshift(newHead)

// Remove tail (unless snake just ate food — handled below)
if (!snake.atePoodThisTick) {
  snake.segments.pop()
}
```

### Collision Detection

Checked every tick, in this order:

1. **Wall collision:** `newHead.x < 0 || newHead.x >= gridSize || newHead.y < 0 || newHead.y >= gridSize`
2. **Self collision:** `newHead` matches any segment in `snake.segments` (skip head)
3. **Other snake collision:** `newHead` matches any segment of any other living snake
4. **Head-to-head collision:** Two snakes' heads land on same cell → both die

If any collision detected: `snake.isAlive = false`, play death sound/animation.

### Food Spawning

- Minimum 2 food items on board at all times (for 2 players, scales +1 per player)
- Max 1 golden food at a time
- Spawn position: random empty cell (not occupied by snake or other food)
- Golden food appears every 10 ticks, worth 3× points, disappears after 5 ticks if not eaten

### Score Calculation

| Event | Points |
|---|---|
| Eat normal food | +10 |
| Eat golden food | +30 |
| Opponent dies (while you're alive) | +25 |
| Survival bonus (per 5 ticks alive) | +5 |

### Win Condition

- **2 players:** Last snake alive wins
- **3–4 players:** Last snake alive wins
- **Edge case:** If last 2 snakes die on same tick → player with higher score wins

---

## 13. Scoring & Leaderboard System

### Saving Scores (End of Game)

Only the **host** saves scores for all players (to avoid duplicate writes):

```typescript
// Host calls this after game ends
async function saveGameResults(gameState: GameState, roomId: string) {
  const results = gameState.snakes.map(snake => ({
    user_id: snake.id,
    room_id: roomId,
    score: snake.score,
    food_eaten: snake.foodEaten,
    survival_time_seconds: snake.survivalTime,
    is_winner: snake.id === gameState.winner?.id
  }))

  await supabase.from('scores').insert(results)

  // Update profiles
  for (const result of results) {
    await supabase.rpc('update_player_stats', {
      p_user_id: result.user_id,
      p_score: result.score,
      p_is_winner: result.is_winner
    })
  }
}
```

### Leaderboard Query

```sql
-- All-time top 50 scores
select
  s.score,
  s.food_eaten,
  s.created_at,
  p.username,
  p.avatar_url
from scores s
join profiles p on p.id = s.user_id
order by s.score desc
limit 50;

-- Weekly top scores
select ... where s.created_at > now() - interval '7 days' ...

-- Most wins
select username, avatar_url, total_wins, total_games
from profiles
order by total_wins desc
limit 50;
```

---

## 14. Power-Up System

Power-ups spawn randomly on the grid. When a snake's head moves onto a power-up cell, the effect activates.

### Power-Up Types

| Power-Up | Icon | Effect | Duration | Spawn Chance |
|---|---|---|---|---|
| Speed Boost | ⚡ | Snake moves 2× faster | 5 ticks | 15% |
| Shield | 🛡️ | Survive 1 wall/snake collision | 8 ticks | 10% |
| Score Multiplier | ⭐ | 2× points for food eaten | 10 ticks | 12% |
| Shrink | ✂️ | Remove last 3 tail segments | Instant | 8% |
| Slow Others | 🌀 | All other snakes move at half speed | 5 ticks | 5% |
| Ghost | 👻 | Pass through other snakes (not walls) | 4 ticks | 5% |

### Power-Up Spawning Rules

- Max 2 power-ups on board at once
- Minimum 20 ticks between spawns
- Random position on empty cell
- Visual: glowing animated icon on the grid cell
- Disappears if not collected after 15 ticks

### Effect Stacking

Effects do **not** stack. If a snake picks up a power-up while one is active, the new one **replaces** the current one (unless same type — then duration resets).

---

## 15. Sound & Visual Effects

### Sounds (via Howler.js)

| Sound | File | Trigger |
|---|---|---|
| Food eaten | `eat.mp3` | Snake eats normal food |
| Golden food | `golden.mp3` | Snake eats golden food |
| Death | `die.mp3` | Your snake dies |
| Power-up | `powerup.mp3` | Power-up collected |
| Win | `win.mp3` | You win the game |
| Lose | `lose.mp3` | You lose (another wins) |
| Countdown | `countdown.mp3` | 3-2-1 beeps |
| Chat | `chat.mp3` | New chat message |

All sounds respect a global mute toggle stored in `localStorage`.

### Visual Effects

| Effect | How |
|---|---|
| Score pop-up | `+10` floating text fades up from food position, CSS animation |
| Snake death | Snake flashes red 3 times, then fades to gray |
| Power-up glow | Box shadow pulse animation on power-up cell |
| Golden food | Rotating golden star CSS animation |
| Winner celebration | Confetti animation using `canvas-confetti` library |
| Countdown | Large centered overlay with scale + fade animation |
| Snake eyes | Two white dots drawn on snake head, rotated by direction |

---

## 16. Mobile Support

### Touch Controls

Two options shown on mobile:
1. **D-Pad overlay** — 4 arrow buttons rendered over canvas
2. **Swipe detection** — Detect swipe direction on canvas element

```typescript
// hooks/useSwipe.ts
const MIN_SWIPE_DISTANCE = 30

let touchStartX = 0
let touchStartY = 0

canvas.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX
  touchStartY = e.touches[0].clientY
})

canvas.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX
  const dy = e.changedTouches[0].clientY - touchStartY

  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > MIN_SWIPE_DISTANCE) {
    changeDirection(dx > 0 ? 'RIGHT' : 'LEFT')
  } else if (Math.abs(dy) > MIN_SWIPE_DISTANCE) {
    changeDirection(dy > 0 ? 'DOWN' : 'UP')
  }
})
```

### Responsive Layout

- Canvas scales to fit viewport width on mobile
- Player list moves below canvas on small screens
- Chat is collapsed by default on mobile (tap to expand)
- D-Pad shown only on touch devices (`ontouchstart in window`)

---

## 17. Environment Variables

Create `.env.local` in the project root. **Never commit this file.**

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional: for server-side operations with full privileges
# SUPABASE_SERVICE_ROLE_KEY=your-service-role-key (keep this secret, server only)
```

For production on Vercel, add these same variables in:
**Vercel Dashboard → Project → Settings → Environment Variables**

---

## 18. Deployment (Vercel)

### Step-by-Step Deploy

1. Push code to GitHub repository
2. Go to [vercel.com](https://vercel.com) → "Import Project"
3. Select your GitHub repo
4. Framework: **Next.js** (auto-detected)
5. Add all environment variables from Section 17
6. Click **Deploy**

### After Deploying

1. Copy your Vercel URL (e.g., `https://snake-battle.vercel.app`)
2. Go to Supabase → Authentication → URL Configuration
3. Add your Vercel URL to **Site URL** and **Redirect URLs**
4. Update `NEXT_PUBLIC_APP_URL` env var in Vercel to your production URL
5. Redeploy

### Vercel Free Tier Limits

| Resource | Free Limit | Our Usage |
|---|---|---|
| Bandwidth | 100GB/mo | Very low (game state is small JSON) |
| Serverless Function Invocations | 100K/mo | Should be fine for testing |
| Build time | 6,000 min/mo | Not a concern |

---

## 19. Development Phases

### Phase 1 — Foundation (Week 1)
- [ ] Project setup (Next.js + Tailwind + Supabase)
- [ ] Supabase DB schema migrations
- [ ] Auth: login, signup, Google OAuth, protected routes
- [ ] Basic dashboard page
- [ ] Room creation and joining API

### Phase 2 — Game Engine (Week 2)
- [ ] Single-player snake on canvas (keyboard controls)
- [ ] Food spawning and eating
- [ ] Score tracking
- [ ] Game over detection

### Phase 3 — Multiplayer (Week 3)
- [ ] Supabase Realtime channel setup
- [ ] Host game loop broadcasting state
- [ ] Other players receive + render state
- [ ] Input broadcasting (direction changes)
- [ ] Lobby system (ready up, start game)
- [ ] Player disconnect handling

### Phase 4 — Polish (Week 4)
- [ ] Power-up system
- [ ] Sound effects
- [ ] Visual effects (score popups, death animation, winner confetti)
- [ ] Leaderboard page
- [ ] User profile page
- [ ] Mobile touch controls
- [ ] In-game chat
- [ ] Spectator mode

### Phase 5 — Deploy & Test (Week 5)
- [ ] Deploy to Vercel
- [ ] Configure Supabase production auth URLs
- [ ] End-to-end multiplayer testing
- [ ] Performance testing (latency, frame rate)
- [ ] Bug fixes

---

## 20. File-by-File Breakdown

### `app/layout.tsx`
Root layout wrapping all pages. Sets up HTML structure, loads fonts, wraps children in any global providers (e.g., theme provider, auth context if needed).

### `app/page.tsx`
Public landing page. Checks if user is logged in — if so, redirect to `/dashboard`. Otherwise show marketing content.

### `app/dashboard/page.tsx`
Protected server component. Fetches: current user profile, list of public waiting rooms. Passes data to client components.

### `app/lobby/[roomId]/page.tsx`
Fetches room data server-side. Subscribes to Supabase Realtime presence on mount for live player list. Shows lobby UI.

### `app/game/[roomId]/page.tsx`
The main game page. On mount, joins the Supabase Realtime channel. If user is host: starts game loop. If not host: listens for state broadcasts and renders.

### `components/game/GameCanvas.tsx`
Core component. Takes `gameState` as prop. Renders HTML5 Canvas element. Uses `useEffect` + `requestAnimationFrame` to draw the current state.

### `hooks/useGame.ts`
The biggest hook. Manages entire game state. Handles: tick loop (`setInterval`), snake movement, collision detection, food spawning, power-up logic, score calculation. Used only on the **host** browser.

### `hooks/useGameChannel.ts`
Sets up the Supabase Realtime channel subscription. Handles: joining channel, broadcasting events, receiving events, presence tracking, cleanup on unmount.

### `lib/game/engine.ts`
Pure functions for game logic (no React). Can be unit tested independently. Includes: `moveSnake()`, `checkCollision()`, `spawnFood()`, `applyPowerUp()`, `calculateScore()`.

### `lib/game/constants.ts`
Game configuration values:
```typescript
export const GRID_SIZES = { small: 15, medium: 20, large: 25, xlarge: 30 }
export const TICK_RATES = { slow: 200, normal: 150, fast: 100 }
export const PLAYER_COLORS = ['#22c55e', '#ef4444', '#3b82f6', '#f59e0b']
export const FOOD_VALUE = { normal: 10, golden: 30 }
export const POWER_UP_DURATION = { speed: 5, shield: 8, multiplier: 10, ghost: 4 }
export const DIRECTIONS = { UP: {x:0,y:-1}, DOWN: {x:0,y:1}, LEFT: {x:-1,y:0}, RIGHT: {x:1,y:0} }
```

---

## ✅ Summary Checklist

### Must-Have Features
- [x] Auth (email + Google)
- [x] Room creation + joining (public + private with code)
- [x] Real-time multiplayer 2–4 players
- [x] Snake game with collision detection
- [x] Live scoring during game
- [x] Game over + winner detection
- [x] Score persistence in Supabase
- [x] Global leaderboard
- [x] User profiles with stats
- [x] Mobile touch support
- [x] Deploy to Vercel (free)

### Nice-to-Have Features
- [x] Power-up system
- [x] In-game chat
- [x] Spectator mode
- [x] Sound effects
- [x] Visual effects + animations
- [x] Golden food mechanic
- [x] Room settings customization

---

*Generated plan for: Snake Battle Royale | Stack: Next.js 14 · Tailwind CSS · Supabase · Vercel*
