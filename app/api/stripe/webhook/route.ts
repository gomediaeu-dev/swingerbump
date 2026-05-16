import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { prisma } from '@/lib/db'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_demo')

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_test_secret'

export async function POST(req: NextRequest) {
  try {
    const body = await req.text()
    const sig = req.headers.get('stripe-signature') || ''

    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret)
    } catch (err) {
      console.error('Webhook signature verification failed:', err)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionCreatedOrUpdated(event.data.object as Stripe.Subscription)
        break

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break

      case 'charge.succeeded':
        await handleChargeSucceeded(event.data.object as Stripe.Charge)
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    const message = error instanceof Error ? error.message : 'Webhook processing failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

async function handleSubscriptionCreatedOrUpdated(subscription: Stripe.Subscription) {
  const userId = (subscription.metadata as Record<string, string>)?.userId
  if (!userId) {
    console.warn('No userId in subscription metadata:', subscription.id)
    return
  }

  const status = subscription.status

  // Calculate plan expiry based on current billing cycle
  let planExpiresAt: Date | null = null
  const periodEnd = (subscription as any).current_period_end
  if (periodEnd) {
    planExpiresAt = new Date(periodEnd * 1000)
  }

  const plan = status === 'active' ? 'premium' : 'free'

  await prisma.user.update({
    where: { id: userId },
    data: {
      plan,
      planExpiresAt,
      stripeCustomerId: subscription.customer as string,
    },
  })

  console.log(`Subscription ${subscription.id} processed for user ${userId}: ${status}`)
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const userId = (subscription.metadata as Record<string, string>)?.userId
  if (!userId) {
    console.warn('No userId in subscription metadata:', subscription.id)
    return
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      plan: 'free',
      planExpiresAt: null,
    },
  })

  console.log(`Subscription ${subscription.id} cancelled for user ${userId}`)
}

async function handleChargeSucceeded(charge: Stripe.Charge) {
  const invoiceId = (charge as any).invoice
  if (invoiceId) {
    const invoice = await stripe.invoices.retrieve(invoiceId as string)
    const subscriptionId = (invoice as any).subscription
    if (subscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(subscriptionId as string)
      await handleSubscriptionCreatedOrUpdated(subscription)
    }
  }
}
