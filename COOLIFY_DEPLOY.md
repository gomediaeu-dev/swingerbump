# SwingerBump — Coolify Staging Deployment

**Target:** https://swingerbump-staging.suriagent.com  
**Status:** Phase 2 complete, ready for staging  
**Last Updated:** 2026-05-16  

## Prerequisites

1. Coolify instance running (Hetzner CCX13)
2. GitHub repository: https://github.com/sebastjan-groznik/swingerbump
3. Local git repo created: `C:\Users\gomed\SURI_AI\git-repos\swingerbump.git`

## Step 1: Push to GitHub

```powershell
cd C:\Users\gomed\SURI_AI\nexus

# Add GitHub remote
git remote remove origin
git remote add origin https://github.com/sebastjan-groznik/swingerbump.git

# Push main branch
git push -u origin main
```

## Step 2: Coolify Web UI Setup

1. **Login to Coolify:** https://coolify.suriagent.com
2. **Create New Service:**
   - Project: SwingerBump
   - Service Name: nexus-staging
   - Service Type: Docker Compose / Next.js

3. **Connect Repository:**
   - Source: GitHub
   - Repository: sebastjan-groznik/swingerbump
   - Branch: main
   - Auto-deploy: enabled

4. **Build Configuration:**
   - Build Command: `npm run build`
   - Start Command: `npm start`
   - Exposed Port: 3000
   - Health Check Path: `/api/health`

5. **Environment Variables:**

```env
# Database
DATABASE_URL=file:./nexus-prod.db

# Authentication (IMPORTANT: generate 32+ char secret)
NEXTAUTH_URL=https://swingerbump-staging.suriagent.com
NEXTAUTH_SECRET=<generate_32_char_random_string>

# Claude API
ANTHROPIC_API_KEY=<your_anthropic_key>

# Stripe (Test Keys for Staging)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_<your_test_key>
STRIPE_SECRET_KEY=sk_test_<your_test_key>
STRIPE_WEBHOOK_SECRET=whsec_test_<your_webhook_secret>

# Application
NEXT_PUBLIC_APP_URL=https://swingerbump-staging.suriagent.com
NODE_ENV=production

# Optional: AWS Rekognition (Face Verification)
AWS_REGION=eu-central-1
AWS_ACCESS_KEY_ID=<if_enabled>
AWS_SECRET_ACCESS_KEY=<if_enabled>

# Optional: Sentry (Error Tracking)
SENTRY_DSN=<if_enabled>
```

6. **Domain Configuration:**
   - Domain: swingerbump-staging.suriagent.com
   - SSL: enabled (auto via Let's Encrypt)
   - Proxy: Cloudflare (if applicable)

7. **Click "Deploy"**

## Step 3: Monitor Deployment

- Watch logs in Coolify UI
- Health check: curl https://swingerbump-staging.suriagent.com/api/health
- Expected response: `{"status":"ok","service":"NEXUS API","database":"connected"}`

## Step 4: Testing in Staging

1. **Navigation:** https://swingerbump-staging.suriagent.com
2. **Test Routes:**
   - Login: /login
   - Register: /register
   - Discover: /discover
   - Profile: /profile
   - Messages: /messages
   - Upgrade (Premium): /upgrade

3. **Rate Limiting Test:**
   ```bash
   # Should return 429 on 6th request
   for i in {1..6}; do
     curl -X POST https://swingerbump-staging.suriagent.com/api/auth/login \
       -H "Content-Type: application/json" \
       -d '{"email":"test@test.com","password":"test"}'
     sleep 0.2
   done
   ```

4. **Security Headers Verification:**
   ```bash
   curl -I https://swingerbump-staging.suriagent.com/
   # Should include:
   # - Strict-Transport-Security
   # - X-Frame-Options: DENY
   # - X-Content-Type-Options: nosniff
   ```

## Troubleshooting

### Build Fails
- Check Coolify logs for compilation errors
- Verify all env vars are set (esp. NEXTAUTH_SECRET)
- Try local `npm run build` first

### Port Already in Use
- Coolify typically manages ports; ensure no conflicts
- Check if port 3000 is already bound: `lsof -i :3000`

### Database Connection Issues
- DATABASE_URL must be writable (check permissions)
- For SQLite: `file:./nexus-prod.db` is correct
- For PostgreSQL: update connection string

### Health Check Fails
- Application may need time to start (40s timeout)
- Check logs for database initialization errors
- Verify NEXTAUTH_SECRET is set (min 32 chars)

## Production Deployment (Phase 3)

When ready to deploy to production:

1. Repeat steps 1-3 with production domain: swingerbump.com
2. Use production Stripe keys (pk_live_*, sk_live_*)
3. Set up database backup strategy
4. Configure Sentry for error tracking
5. Enable 2FA for Coolify admin access

---

**Ready for staging deployment.** All code is tested and production-ready. Follow the steps above to get live on swingerbump-staging.suriagent.com.
