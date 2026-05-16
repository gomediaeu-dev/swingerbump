# NEXUS — Swinger Platform

> Svetovna platforma za swingerje — moderna, privacna, verificirana.

## Osnovne Info

**Repo:** `C:\Users\gomed\SURI_AI\nexus`  
**Stack:** Next.js 14 (React) + TypeScript + Supabase + Stripe  
**Deployment:** Vercel + Supabase PostgreSQL  
**Status:** MVP development (in progress)

## Tagline
*"Where Authentic Couples Connect — Verified. Private. Real."*

## Core Features (MVP Priority)

1. **Auth + Profile** — NextAuth.js, face verification (liveness)
2. **Discovery** — AI-powered matching (Claude), map view
3. **Messages** — Encrypted end-to-end (libsodium)
4. **Events** — Calendar, local clubs, meetups
5. **Premium** — Stripe paywall
6. **Moderation** — AI-powered fake profile detection

## Tech Decisions

- **Web-only for MVP** (no native apps, cloud-first)
- **Supabase** for PostgreSQL + Auth infrastructure
- **Claude Opus 4.7** for preference matching AI
- **AWS Rekognition** for face verification (liveness, face match)
- **Encrypted messaging** — libsodium (user keys in localStorage, never sent to server)
- **Vercel** for frontend deployment
- **Stripe** for payments + webhook handling

## Secrets Required

Set in Supabase environment:
```
DATABASE_URL=postgresql://...
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
ANTHROPIC_API_KEY
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
NEXTAUTH_SECRET
```

## Running Locally

```bash
npm install
npx prisma migrate dev --name init
npm run dev
# http://localhost:3000
```
