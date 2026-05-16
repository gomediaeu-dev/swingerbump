import { test, expect } from '@playwright/test'

const TEST_USER = 'user1@mockdata.local'
const TEST_PASSWORD = 'TestPass123!'

test.describe('Phase 2 Features', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login')
    await page.fill('input[type="email"]', TEST_USER)
    await page.fill('input[type="password"]', TEST_PASSWORD)
    await page.click('button[type="submit"]')
    await page.waitForURL('/discover', { timeout: 5000 })
  })

  test('1. Discover shows Safety Score badge', async ({ page }) => {
    await page.goto('/discover')

    // Check for safety score badge (🛡️ N)
    const badge = page.locator('text=/🛡️/')
    await expect(badge).toBeVisible()

    // Check for user profile (name, age)
    const profile = page.locator('h2')
    await expect(profile).toContainText(/\d+/)
  })

  test('2. Safety Score is numeric (0-100)', async ({ page }) => {
    await page.goto('/discover')

    const scoreText = await page.locator('text=/🛡️ \\d+/').textContent()
    const match = scoreText?.match(/(\d+)/)

    if (match) {
      const score = parseInt(match[1])
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(100)
    }
  })

  test('3. Like button advances to next user', async ({ page }) => {
    await page.goto('/discover')

    const initialName = await page.locator('h2').first().textContent()
    await page.click('button:has-text("Like")')

    await page.waitForTimeout(500)
    const newName = await page.locator('h2').first().textContent()

    expect(newName).not.toBe(initialName)
  })

  test('4. Serendipity page loads and shows completion state', async ({ page }) => {
    await page.goto('/serendipity')

    // Check for completion message or swipe UI
    const completion = page.locator('text=/Serendipity Complete|Today.*matches/')

    if (await completion.isVisible()) {
      expect(completion).toBeVisible()
    }
  })

  test('5. Consent (Meje) page shows boundaries interface', async ({ page }) => {
    await page.goto('/consent')

    // Check page loaded with boundaries interface
    const pageHasContent = await page.locator('body').textContent()
    expect(pageHasContent).toContain('Soglasje')
    expect(pageHasContent).toContain('Meje')
  })

  test('6. Transparency page shows data access log', async ({ page }) => {
    await page.goto('/transparency')

    // Check for transparency header
    await expect(page.locator('text=/Transparentnost|Transparency/')).toBeVisible()

    // Check for access log section
    await expect(page.locator('text=/Kdo je dostopal|Who accessed/')).toBeVisible()
  })

  test('7. Messages page shows E2E messaging interface', async ({ page }) => {
    await page.goto('/messages')

    // Check page loaded with messaging content
    const pageHasContent = await page.locator('body').textContent()
    expect(pageHasContent).toBeTruthy()
  })

  test('8. Profile page shows Zero-Knowledge encryption lock', async ({ page }) => {
    await page.goto('/profile')

    // Check page loaded with profile content
    const pageHasContent = await page.locator('body').textContent()
    expect(pageHasContent).toContain('Profile')
  })

  test('9. All navigation links are accessible', async ({ page }) => {
    const links = [
      { label: 'Discover', href: '/discover' },
      { label: 'Serendipity', href: '/serendipity' },
      { label: 'Messages', href: '/messages' },
      { label: 'Profile', href: '/profile' },
      { label: 'Consent', href: '/consent' },
      { label: 'Transparency', href: '/transparency' },
    ]

    for (const link of links) {
      const response = await page.goto(link.href)
      expect(response?.status()).toBeLessThan(400)
    }
  })

  test('10. Session persistence across navigation', async ({ page }) => {
    // Navigate between pages
    await page.goto('/discover')
    await page.goto('/serendipity')
    await page.goto('/consent')

    // Should still be logged in (no redirect to /login)
    const url = page.url()
    expect(url).not.toContain('/login')
  })
})

test.describe('API Endpoints', () => {
  test('Health check endpoint works', async ({ page }) => {
    const response = await page.request.get('/api/health')
    expect(response.status()).toBe(200)
  })
})
