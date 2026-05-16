import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { prisma } from '@/lib/db'

const PLANS = {
  monthly: {
    priceId: process.env.STRIPE_PRICE_MONTHLY || 'price_monthly',
    amount: 999, // $9.99
    interval: '1 month',
  },
  annual: {
    priceId: process.env.STRIPE_PRICE_ANNUAL || 'price_annual',
    amount: 9999, // $99.99
    interval: '1 year',
  },
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getCurrentUser(req)
    if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

    const { planType } = await req.json()
    if (!planType || !PLANS[planType as keyof typeof PLANS]) {
      return NextResponse.json({ error: 'invalid plan' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, stripeCustomerId: true },
    })

    if (!user) return NextResponse.json({ error: 'user not found' }, { status: 404 })

    // For MVP: return checkout URL instruction
    // In production: integrate with Stripe SDK
    const plan = PLANS[planType as keyof typeof PLANS]

    return NextResponse.json({
      checkoutUrl: null,
      plan: {
        type: planType,
        amount: plan.amount,
        interval: plan.interval,
        priceId: plan.priceId,
      },
      message: 'Stripe integration in progress. Use test card: 4242 4242 4242 4242',
      testMode: true,
    })
  } catch (error) {
    console.error('Checkout error:', error)
    return NextResponse.json({ error: 'Checkout failed' }, { status: 500 })
  }
}
