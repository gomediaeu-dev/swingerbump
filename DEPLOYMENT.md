# NEXUS Phase 3 — Deployment Guide

## Overview

NEXUS is a privacy-first swinger platform with Phase 3 Premium Paywall:
- **Payment Processing:** Stripe integration with webhook handlers
- **Feature Gating:** Free tier (20 profiles/day discover limit) vs Premium unlimited
- **Access Logging:** Data transparency with centralized logging
- **AI Matching:** Serendipity with Claude API integration
- **Zero-Knowledge:** Encrypted profiles & consent boundaries

## Deployment Options

### 1. Coolify (Recommended for MVP)

#### Prerequisites
- Coolify instance running on Hetzner or other VPS
- Docker support
- PostgreSQL or SQLite database

#### Steps

```bash
# Push code to git repository
git push origin main

# In Coolify UI:
# 1. Create new service
# 2. Connect to GitHub repository: SURI_AI/nexus
# 3. Configure environment variables (see .env.example)
# 4. Set build command: npm run build
# 5. Set start command: npm start
# 6. Expose port: 3000
# 7. Deploy
```

#### Environment Variables Required

```
# Database
DATABASE_URL=file:./nexus-prod.db

# Authentication
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=generated_32char_secret_(min_32_chars)

# Claude API (Serendipity AI Matching)
ANTHROPIC_API_KEY=sk-ant-...

# Stripe (Payment Processing)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_MONTHLY=price_1234567890
STRIPE_PRICE_ANNUAL=price_0987654321

# Application
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NODE_ENV=production

# Optional: AWS Rekognition (Face Verification)
AWS_REGION=eu-central-1
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
```

### 2. Docker Compose (Local Testing)

```bash
# Build and run
docker-compose up --build

# Application will be available at http://localhost:3000
```

#### docker-compose.yml

```yaml
version: '3.8'
services:
  nexus:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: file:./nexus-dev.db
      NODE_ENV: production
      NEXTAUTH_SECRET: your-secret-min-32-chars
      ANTHROPIC_API_KEY: your_api_key
    volumes:
      - ./data:/app/data
```

### 3. Traditional Node.js Deployment

```bash
# Install dependencies
npm install --production

# Build application
npm run build

# Start
npm start
```

## Post-Deployment Checklist

- [ ] Health check passes: `GET /api/health`
- [ ] Register test user works
- [ ] Login and session management working
- [ ] Discover page loads with safety scores
- [ ] Serendipity matching returns results (requires verified users)
- [ ] Consent boundaries CRUD operational
- [ ] Transparency report accessible
- [ ] Encrypted messaging functional
- [ ] Stripe webhook receiving events

## Monitoring & Logging

Health check endpoint: `/api/health`

Database: SQLite file at `./nexus-prod.db` (or specify via DATABASE_URL)

Logs: Check container logs or Next.js console output

## Scaling Considerations

### Current Limitations (MVP)
- SQLite (single process)
- No session replication
- In-memory caches not shared

### Future Upgrades
- Switch to PostgreSQL for multi-process
- Add Redis for sessions and caching
- Implement queue workers for heavy processing

## Security Checklist

- [ ] HTTPS enforced (Cloudflare or nginx)
- [ ] CORS properly configured
- [ ] ANTHROPIC_API_KEY not in git
- [ ] Database backups automated
- [ ] Rate limiting configured
- [ ] Audit logs enabled via access_log table

## Domain & SSL

If using Coolify + Cloudflare:
1. Point domain to Coolify instance IP
2. Enable Cloudflare CNAME
3. Coolify auto-provisions SSL via Let's Encrypt
4. Update NEXTAUTH_URL to match domain

## Support

For issues or questions, check:
- `/api/health` endpoint status
- Next.js build logs
- Environment variable configuration
- Database connectivity

---

Deployed with ❤️ using Coolify + Hetzner
