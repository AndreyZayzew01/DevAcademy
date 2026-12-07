import { expect, test } from '@playwright/test'

test('trace viewer filters synthetic events and shows the selected span chain', async ({ page }) => {
  await page.goto('/modules/m04/simulators')
  await page.getByRole('button', { name: 'Traces' }).click()
  await page.getByLabel('Trace ID').fill('trace-demo-42')
  await page.getByLabel('Service').selectOption('account')
  await page.getByLabel('Уровень').selectOption('ERROR')
  await expect(page.getByRole('status')).toContainText('Найдено событий: 1')
  await expect(page.getByText('Account dependency превысила timeout.')).toBeVisible()
  await expect(page.getByText(/account · debitAndCredit/)).toBeVisible()
  await expect(page.getByText(/не доказывает commit/)).toBeVisible()
})
