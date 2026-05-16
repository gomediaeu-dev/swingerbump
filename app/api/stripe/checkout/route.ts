import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getCurrentUser } from '@/lib/session'
import { prisma } from '@/lib/db'
import { rateLimits } from '@/lib/rate-limit'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_demo')

const PLANS = {
  monthly: {
    priceId: process.env.STRIPE_PRICE_MONTHLY || 'price_1A2B3C4D5E6F',
    amount: 999, // $9.99
    interval: '1 month',
  },
  annual: {
    priceId: process.env.STRIPE_PRICE_ANNUAL || 'price_2X9Y8Z7W6V5U',
    amount: 9999, // $99.99
    interval: '1 year',
  },
}

export async function POST(req: NextRequest) {
  // Rate limit: 100 per minute
  const rateLimitResult = await rateLimits.api(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  try {
    const userId = await getCurrentUser(req)
    if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

    const { planType } = await req.json()
    if (!planType || !PLANS[planType as keyof typeof PLANS]) {
      return NextResponse.json({ error: 'invalid plan' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, stripeCustomerId: true },
    })

    if (!user) return NextResponse.json({ error: 'user not found' }, { status: 404 })

    const plan = PLANS[planType as keyof typeof PLANS]
    let customerId = user.stripeCustomerId

    // Create Stripe customer if doesn't exist
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user.id },
      })
      customerId = customer.id
      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customerId },
      })
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: plan.priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/upgrade?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/upgrade?cancelled=true`,
      metadata: { userId, planType },
    })

    return NextResponse.json({
      checkoutUrl: session.url,
      sessionId: session.id,
      plan: {
        type: planType,
        amount: plan.amount,
        interval: plan.interval,
      },
    })
  } catch (error) {
    console.error('Checkout error:', error)
    const message = error instanceof Error ? error.message : 'Checkout failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
