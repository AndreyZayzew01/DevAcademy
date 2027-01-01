import { test, expect } from '@playwright/test'

test('новый профиль ведёт в первый урок и сохраняет его при перезагрузке', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Обзор обучения' })).toBeVisible()
  await page.getByRole('link', { name: 'Начать обучение' }).click()
  await expect(page).toHaveURL(/\/lessons\//)
  await expect(page.getByLabel('Теория изучена')).toBeVisible()
  const lessonPath = new URL(page.url()).pathname
  await page.goto('/')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Продолжить обучение' })).toHaveAttribute(
    'href',
    lessonPath,
  )
})

test('карта на телефоне доступна через главное меню', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Открыть меню' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Карта обучения' }).click()
  await expect(page.getByRole('heading', { name: 'Карта обучения', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})


for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`верхняя панель остаётся доступной при прокрутке урока (${viewport.width}px)`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/lessons/f01')
    await expect(page.locator('.study-page-head').getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('.study-reading .study-markdown')).toBeVisible()

    const topbar = page.getByRole('banner')
    await page.evaluate(() => window.scrollTo(0, 600))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)
    await expect.poll(async () => (await topbar.boundingBox())?.y).toBe(0)
    await topbar.getByRole('button', { name: 'Включить тёмную тему' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })
}
