import { NextRequest, NextResponse } from 'next/server'

const PUBLIC_ROUTES = ['/api/auth/login', '/api/auth/register', '/api/health', '/login', '/register', '/upgrade']
const AUTH_ROUTES = ['/discover', '/serendipity', '/consent', '/transparency', '/messages', '/profile', '/events', '/api/users', '/api/messages']

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next()
  }

  // Check auth for protected routes
  if (AUTH_ROUTES.some((route) => pathname.startsWith(route))) {
    const sessionToken = req.cookies.get('nexus_session')?.value

    if (!sessionToken) {
      if (pathname.startsWith('/api')) {
        return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
      }
      return NextResponse.redirect(new URL('/login', req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
