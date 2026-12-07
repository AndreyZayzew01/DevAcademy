import { test, expect } from '@playwright/test'
import type { Page, Locator } from '@playwright/test'

async function chooseRubric(page: Page | Locator) {
  for (const [label, n] of [
    ['Точность понятий', '3'],
    ['Полнота', '2'],
    ['Практическое применение', '2'],
    ['Аргументация', '1'],
    ['Ясность', '1'],
  ])
    await page.getByLabel(label, { exact: true }).selectOption(n)
  await page.getByRole('button', { name: /Сохранить самооценку/ }).click()
}

test('прежний профиль открывает сохранённый конспект и сохраняет ручное повторение', async ({
  page,
}) => {
  const at = '2026-01-01T08:00:00.000Z'
  const data = {
    version: 1,
    lastLesson: 'l01',
    theme: 'dark',
    favorites: ['q01-1'],
    tasks: {},
    questions: {},
    history: [],
    interviews: [],
    lessons: {
      l01: {
        flags: { theory: true, examples: false, quiz: false, practice: false, explain: false },
        note: 'Мой прежний конспект',
        rating: 0,
        openedAt: at,
        lastReview: null,
        nextReview: null,
      },
    },
  }
  await page.goto('/')
  await page.evaluate(
    (snapshot) => localStorage.setItem('devacademy.progress', JSON.stringify(snapshot)),
    data,
  )
  await page.goto('/lessons/l01?tab=notes')
  await expect(page.getByLabel('Ваш конспект')).toHaveValue('Мой прежний конспект')
  await expect(page.getByLabel('Теория изучена')).toBeChecked()
  await page.getByRole('button', { name: 'Отметить для повторения' }).click()
  await expect(page.getByText(/Следующее повторение/)).toBeVisible()
  await page.goto('/review')
  await expect(page.getByRole('link', { name: /Уровни тестирования/ })).toBeVisible()
  await page.goto('/favorites')
  await expect(page.getByRole('link', { name: /Чем отличаются Unit/ })).toBeVisible()
})

test('тренажёр записывает пять признаков и открытую самооценку отдельно', async ({ page }) => {
  await page.goto('/modules/m01/workshop?lab=classify')
  const first = page.locator('article.study-work').first()
  for (const [i, v] of [
    'Компонентный',
    'Функциональная',
    'Регрессия',
    'Внешняя спецификация',
    'Да',
  ].entries())
    await first.getByRole('combobox').nth(i).selectOption(v)
  await first.getByRole('button', { name: 'Проверить ответ' }).click()
  await expect(first.getByRole('status')).toContainText('Решено верно')
  await page.goto('/practice?id=lab-triage-1')
  await page.getByRole('combobox', { name: 'Severity', exact: true }).selectOption('Высокая')
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('В ближайший спринт')
  await page.getByRole('textbox').fill('Проверю резервную выгрузку до срока сверки и согласую очередь.')
  await page.getByRole('button', { name: 'Сохранить решение' }).click()
  await page.getByRole('button', { name: 'Сверить с эталоном' }).click()
  await chooseRubric(page)
  await page.getByRole('button', { name: 'Отметить задачу выполненной' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Сверить с эталоном' }).click()
  await expect(page.getByText('Ваша оценка · 9 / 10')).toBeVisible()
})

test('экзамен переживает перезагрузку, раскрывает разбор после сдачи и сохраняет попытки', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.goto('/modules/m01/exam')
  await page.getByRole('button', { name: 'Начать новую попытку' }).click()
  const attemptUrl = page.url()
  await page.getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Далее' }).click()
  await page.reload()
  await expect(page.getByText('Вопрос 2 из 28')).toBeVisible()
  for (let n = 2; n <= 20; n++) {
    await page.getByRole('radio').first().check()
    await page.getByRole('button', { name: 'Далее' }).click()
  }
  for (let n = 21; n <= 28; n++) {
    await expect(page.getByText('Эталонный ответ', { exact: true })).toHaveCount(0)
    await page
      .getByRole('textbox')
      .fill(
        'Разделю требования и предположения. Проверю наблюдаемый результат и явно укажу остаточный риск.',
      )
    await page.getByRole('button', { name: n === 28 ? 'Завершить экзамен' : 'Далее' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Результаты попытки' })).toBeVisible()
  const caseReview = page.locator('details').nth(20)
  await caseReview.locator('summary').click()
  await chooseRubric(caseReview)
  await expect(page.getByText(/оценено 1 из 8/)).toBeVisible()
  await page.getByRole('button', { name: 'К списку попыток' }).click()
  await page.getByRole('button', { name: 'Начать новую попытку' }).click()
  expect(page.url()).not.toBe(attemptUrl)
  await page.goto(attemptUrl)
  await expect(page.getByText(/оценено 1 из 8/)).toBeVisible()
})

test('импорт отклоняет неверный файл, отмена сброса сохраняет профиль', async ({ page }) => {
  await page.goto('/lessons/l01?tab=notes')
  await page.getByLabel('Ваш конспект').fill('Контроль резервной копии')
  await page.getByRole('button', { name: 'Сохранить заметку' }).click()
  await page.goto('/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Экспортировать JSON' }).click()
  expect((await download).suggestedFilename()).toMatch(/devacademy-.*\.json/)
  await page
    .getByLabel('Файл резервной копии')
    .setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"version":999}'),
    })
  await page.getByRole('button', { name: 'Заменить данные' }).click()
  await expect(page.getByRole('status')).toContainText('не поддерживается')
  await page.getByRole('button', { name: 'Сбросить прогресс' }).click()
  await page.getByRole('button', { name: 'Отмена' }).click()
  await page.goto('/notes')
  await expect(page.getByText('Контроль резервной копии')).toBeVisible()
})
