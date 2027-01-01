import { test, expect } from '@playwright/test'

test('Копирование лекции без панели чтения и поиска', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => { sessionStorage.setItem('lecture', text) } },
    })
  })
  await page.goto('/lessons/l02')
  const copy = page.getByRole('button', { name: 'Скопировать материал лекции' })
  await copy.click()
  await expect(page.getByText('Материал лекции скопирован')).toBeVisible()
  const text = await page.evaluate(() => sessionStorage.getItem('lecture'))
  expect(text!.length).toBeGreaterThan(500)
  expect(text).not.toMatch(/Сохранить место чтения|Поиск по тексту раздела/)
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error() } })
  await copy.click()
  await expect(page.getByText(/Не удалось скопировать лекцию/)).toBeVisible()
})
