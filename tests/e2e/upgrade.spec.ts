import { test, expect } from '@playwright/test'

test.describe('Upgrade Flow', () => {
  test('should load upgrade page', async ({ page }) => {
    await page.goto('/upgrade')
    await expect(page.locator('h1')).toContainText('SwingerBump Premium')
    await expect(page.locator('text=Monthly Premium')).toBeVisible()
    await expect(page.locator('text=Annual Premium')).toBeVisible()
  })

  test('should show success message with success=true param', async ({ page }) => {
    await page.goto('/upgrade?success=true')
    await expect(page.locator('text=Preplačilo je uspešno')).toBeVisible()
    await expect(page.locator('text=premium račun je aktiven')).toBeVisible()
  })

  test('should show error message with cancelled=true param', async ({ page }) => {
    await page.goto('/upgrade?cancelled=true')
    await expect(page.locator('text=Preplačilo je bilo preklicano')).toBeVisible()
  })

  test('should display plan details', async ({ page }) => {
    await page.goto('/upgrade')

    // Check monthly plan
    const monthlyCard = page.locator('text=Monthly Premium').first()
    await expect(monthlyCard).toBeVisible()
    await expect(monthlyCard.locator('text=$9.99')).toBeVisible()

    // Check annual plan
    const annualCard = page.locator('text=Annual Premium').first()
    await expect(annualCard).toBeVisible()
    await expect(annualCard.locator('text=$99.99')).toBeVisible()
    await expect(annualCard.locator('text=PRIPOROČENO')).toBeVisible()
  })

  test('should show feature list', async ({ page }) => {
    await page.goto('/upgrade')
    await expect(page.locator('text=Safety Score')).toBeVisible()
    await expect(page.locator('text=Serendipity')).toBeVisible()
    await expect(page.locator('text=Unlimited Messaging')).toBeVisible()
    await expect(page.locator('text=Advanced Filters')).toBeVisible()
  })

  test('should display free trial info', async ({ page }) => {
    await page.goto('/upgrade')
    await expect(page.locator('text=7-dnevni brezplačni preizkus')).toBeVisible()
    await expect(page.locator('text=Ni potrebna kreditna kartica')).toBeVisible()
  })
})
