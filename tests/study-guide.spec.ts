import { expect, test } from '@playwright/test'

for (const width of [375, 1440]) {
  test(`Памятка под прогрессом на ширине ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 })
    await page.goto('/lessons/l02')
    const toggle = page.getByRole('button', { name: 'Как правильно учиться?' })
    const body = page.locator('#study-guide-body')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(body.locator('ol li')).toHaveCount(7)
    await expect(body.locator('ul li')).toHaveCount(9)
    await expect(body).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (width === 375) {
      await page.locator('.lesson-progress-toggle').click()
      await expect(body).toBeHidden()
      await expect(page.locator('#lesson-progress-content')).toBeVisible()
    } else {
      await toggle.click()
      await expect(body).toBeHidden()
    }
  })
}
