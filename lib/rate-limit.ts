import { NextRequest, NextResponse } from 'next/server'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitEntry>()

/**
 * Rate limiter middleware.
 * Tracks requests per IP address with time window.
 */
export function rateLimit(
  maxRequests: number = 100,
  windowMs: number = 60000 // 1 minute default
) {
  return async (req: NextRequest) => {
    // Skip rate limiting in test environment
    if (process.env.NODE_ENV === 'test' || process.env.PLAYWRIGHT_TEST === 'true') {
      return {
        remaining: maxRequests,
        reset: Date.now() + windowMs,
      }
    }

    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
    const now = Date.now()

    let entry = store.get(ip)

    // Clean up old entries
    if (!entry || entry.resetAt < now) {
      entry = { count: 0, resetAt: now + windowMs }
      store.set(ip, entry)
    }

    entry.count += 1

    // Check limit
    if (entry.count > maxRequests) {
      return NextResponse.json(
        { error: 'Too many requests', retryAfter: Math.ceil((entry.resetAt - now) / 1000) },
        {
          status: 429,
          headers: {
            'Retry-After': Math.ceil((entry.resetAt - now) / 1000).toString(),
            'X-RateLimit-Limit': maxRequests.toString(),
            'X-RateLimit-Remaining': '0',
          },
        }
      )
    }

    return {
      remaining: maxRequests - entry.count,
      reset: entry.resetAt,
    }
  }
}

/**
 * Per-endpoint rate limiters.
 */
export const rateLimits = {
  // Auth endpoints: 5 attempts per 15 minutes
  auth: rateLimit(5, 15 * 60 * 1000),

  // API endpoints: 100 per minute
  api: rateLimit(100, 60 * 1000),

  // Strict limits: 10 per hour (face verification, critical operations)
  strict: rateLimit(10, 60 * 60 * 1000),
}
