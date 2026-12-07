import { expect, test } from '@playwright/test'

test('architecture exam persists objective and open answers', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/modules/m04/exam')
  await page.getByRole('button', { name: 'Начать экзамен' }).click()
  const radios = page.getByRole('radio')
  for (let index = 0; index < 8; index += 1) await radios.nth(index * 3).check()
  const openAnswers = page.getByRole('textbox')
  for (let index = 0; index < 4; index += 1) await openAnswers.nth(index).fill(`Аргументированный ответ по кейсу ${index + 1}: проверю инвариант, границу и конечное состояние.`)
  await page.getByRole('button', { name: 'Завершить попытку' }).click()
  await expect(page.getByRole('heading', { name: 'Результат попытки' })).toBeVisible()
  await expect(page.getByText(/Теория: \d+ \/ 8 верно/)).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Результат попытки' })).toBeVisible()
  await expect(page.getByText(/Аргументированный ответ по кейсу 4/)).toBeVisible()
})
