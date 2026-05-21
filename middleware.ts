import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  // Only run auth on routes that need it — avoids Supabase call on every asset/page hit
  matcher: [
    '/dashboard/:path*',
    '/lobby/:path*',
    '/game/:path*',
    '/profile/:path*',
    '/shop',
    '/auth/login',
    '/auth/signup',
  ],
}
