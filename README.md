# NEXUS — World-Class Swinger Platform

Modern, privacy-first platform for authentic couples and lifestyle enthusiasts.

## Features

✓ **Verified Profiles** — Liveness detection + face matching (AWS Rekognition)  
✓ **Private Messaging** — End-to-end encrypted (libsodium)  
✓ **AI Matching** — Claude Opus 4.7 powered compatibility matching  
✓ **Events Calendar** — Discover local parties, clubs, lifestyle events  
✓ **Mobile-First Web** — Responsive design, PWA ready  
✓ **GDPR Compliant** — EU-first, data minimization, transparent  
✓ **Freemium Model** — Free tier + premium features  

## Tech Stack

- **Frontend:** Next.js 14 (React) + Tailwind CSS
- **Backend:** Node.js + Express + Prisma ORM
- **Database:** PostgreSQL (Supabase recommended)
- **Auth:** NextAuth.js + Supabase
- **AI/Matching:** Claude Opus 4.7 API
- **Verification:** AWS Rekognition (face verification)
- **Payments:** Stripe
- **Deployment:** Vercel + Supabase

## Quick Start

### 1. Setup Supabase (PostgreSQL + Auth)

```bash
# Create account at supabase.com
# Create new project
# Copy NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### 2. Clone & Install

```bash
cd C:\Users\gomed\SURI_AI\nexus
npm install
```

### 3. Configure Environment

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key
ANTHROPIC_API_KEY=your_claude_key
AWS_REGION=eu-central-1
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
NEXTAUTH_SECRET=$(openssl rand -hex 32)
STRIPE_SECRET_KEY=your_stripe_key
```

### 4. Setup Database

```bash
npx prisma migrate dev --name init
npm run db:seed  # optional
```

### 5. Run Development Server

```bash
npm run dev
# http://localhost:3000
```

## Project Structure

```
nexus/
├── app/                  # Next.js App Router
│   ├── (auth)/          # Login, register, verify
│   ├── (app)/           # Main app (discover, messages, events)
│   └── api/             # API routes
├── components/          # React components
│   └── ui/             # Reusable UI (Button, Card, Input, etc)
├── lib/                # Utilities
│   ├── claude.ts       # Claude API client
│   ├── encryption.ts   # Message encryption
│   ├── db.ts           # Prisma client
│   └── ...
├── prisma/
│   └── schema.prisma   # Database schema
├── public/             # Static assets
└── .env.local          # Environment variables
```

## Core Pages

| Route | Purpose |
|-------|---------|
| `/` | Landing page |
| `/login` | Login |
| `/register` | Sign up |
| `/verify-face` | Face verification (liveness) |
| `/app/discover` | Discovery + matching |
| `/app/messages` | Encrypted chat |
| `/app/events` | Event calendar |
| `/app/profile` | User profile |

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/verify-face` | Face verification |
| GET | `/api/users/discover` | Get profiles to match |
| POST | `/api/users/like` | Like profile |
| GET | `/api/messages` | Chat history |
| POST | `/api/messages` | Send encrypted message |
| GET | `/api/events` | Get events |

## Key Technologies

### Authentication
- NextAuth.js for session management
- Supabase for user data + auth backend
- JWT tokens for API calls

### Encryption
- **TweetNaCl.js** for message encryption
- User keys stored in localStorage (never sent to server)
- Content hash for moderation (SHA-256)

### AI Matching
- Claude Opus 4.7 analyzes preferences + interests
- Real-time ranking based on compatibility
- Generates intro messages

### Face Verification
- AWS Rekognition for liveness detection
- 3D face mapping to prevent spoofing
- Face vector stored for matching (optional)

### Payments
- Stripe for subscription management
- Webhook handling for payment events
- Premium tier unlocks features

## Roadmap

**Phase 1 (MVP — 4 weeks)** ✓
- [x] Auth + registration
- [x] Face verification
- [x] Discovery page
- [x] Messages skeleton
- [ ] Events calendar
- [ ] Premium paywall

**Phase 2 (Community)**
- [ ] Groups / communities
- [ ] Event creation + RSVP
- [ ] Reviews after meetup
- [ ] Lifestyle coaching AI
- [ ] Travel integrations

**Phase 3 (Scale)**
- [ ] B2B white-label API
- [ ] Event organizer tools
- [ ] Analytics dashboard
- [ ] Influencer marketplace

## Important Notes

### GDPR & Privacy
- All data stored in EU servers (Supabase eu-central-1)
- Explicit consent for all data processing
- Right to deletion implemented
- End-to-end encryption for messages

### Moderation
- AI-powered fake profile detection
- Content moderation (no spam, harassment)
- User reporting system
- Verified badge system

### Safety
- Liveness detection prevents catfishing
- Face matching ensures identity consistency
- Rate limiting on messaging
- Device fingerprinting to prevent multi-accounting

## Support

Questions? Email: gomedia.eu@gmail.com

---

**Made with ♥ for the lifestyle community**  
NEXUS — Where Authentic Couples Connect
