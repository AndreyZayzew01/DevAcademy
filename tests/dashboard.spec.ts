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
