import { expect, test } from '@playwright/test'

test('комплексный экзамен сохраняет пять частей, оценивает теорию и выводит темы к повторению', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('qa-exam-e2e-initialized')) { localStorage.clear(); sessionStorage.setItem('qa-exam-e2e-initialized', 'yes') } })
  await page.goto('/modules/m03/exam')
  await page.getByRole('button', { name: 'Начать новую попытку' }).click()
  await expect(page.getByText('Эталон для сравнения')).toHaveCount(0)

  const objectiveCount = (await page.getByRole('radio').count()) / 3
  for (let index = 0; index < objectiveCount; index++)
    await page.getByRole('radio').nth(index * 3).check()
  const written = page.getByRole('textbox')
  for (let index = 0; index < await written.count(); index++)
    await written.nth(index).fill('Уточняю условия, фиксирую воспроизводимые шаги, ожидаемое поведение и остаточный риск проекта.')
  await expect(page.getByText('Эталон для сравнения')).toHaveCount(0)
  await page.getByRole('button', { name: 'Отправить попытку и открыть эталоны' }).click()
  await expect(page.getByText('Объективная теория: 7/43')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Темы к повторению' })).toBeVisible()

  for (const [label, value] of [
    ['Точность терминов: doc-exam-open-1', '3'],
    ['Полнота: doc-exam-open-1', '2'],
    ['Применение к условию: doc-exam-open-1', '2'],
    ['Аргументация решения: doc-exam-open-1', '2'],
    ['Ясность ответа: doc-exam-open-1', '1'],
  ]) await page.getByLabel(label, { exact: true }).selectOption(value)
  await page.getByRole('button', { name: 'Сохранить самооценку' }).first().click()
  await expect(page.getByText('Самооценка: 10/10')).toBeVisible()
  await expect(page.getByRole('link', { name: /Повторить тему/ }).first()).toBeVisible()
})

test('после экзамена показывает coverage gaps из сохранённого QA Workspace', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('qa-exam-gap-initialized')) { localStorage.clear(); sessionStorage.setItem('qa-exam-gap-initialized', 'yes') } })
  await page.goto('/modules/m03/workspace')
  await page.getByLabel('Название проекта').fill('Проект с gap')
  await page.getByRole('combobox').nth(1).selectOption('sandbox')
  await page.getByRole('button', { name: 'Создать проект' }).click()
  await page.getByRole('tab', { name: 'Требования' }).click()
  await page.getByLabel('Название', { exact: true }).fill('Критичное требование без теста')
  await page.getByRole('button', { name: 'Сохранить требование' }).click()
  await page.goto('/modules/m03/exam')
  await page.getByRole('button', { name: 'Начать новую попытку' }).click()
  const objectiveCount = (await page.getByRole('radio').count()) / 3
  for (let index = 0; index < objectiveCount; index++) await page.getByRole('radio').nth(index * 3).check()
  const written = page.getByRole('textbox')
  for (let index = 0; index < await written.count(); index++) await written.nth(index).fill('Фиксирую проверяемые факты, требование и критерии результата для команды.')
  await page.getByRole('button', { name: 'Отправить попытку и открыть эталоны' }).click()
  await expect(page.getByRole('heading', { name: 'Coverage gaps в QA Workspace' })).toBeVisible()
  await expect(page.getByText('Критичное требование без теста')).toBeVisible()
})
