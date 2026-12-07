import { expect, test } from '@playwright/test'

test('прямой маршрут Architecture Lab локализует отказ и сбрасывает учебный сценарий', async ({ page }) => {
  await page.goto('/modules/m04/lab')
  await expect(page.getByRole('heading', { name: 'Путь HTTP-запроса' })).toBeVisible()
  await page.getByRole('radio', { name: 'Сеть' }).check()
  const advance = page.getByRole('button', { name: /следующий шаг/i })
  await advance.click()
  await advance.click()
  await expect(page.getByRole('status')).toContainText('Симуляция остановлена')
  await expect(page.getByRole('alert')).toContainText('сетевую ошибку')
  await page.getByRole('button', { name: /сбросить/i }).click()
  await expect(page.getByRole('status')).toContainText('Готово к запуску')
})
