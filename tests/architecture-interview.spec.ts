import { expect, test } from '@playwright/test'
import {readFileSync} from 'node:fs'
const catalog=JSON.parse(readFileSync(new URL('../src/content/catalog-summary.json',import.meta.url),'utf8')) as {lessons:{id:string;moduleId:string}[];questions:{lessonId:string}[]}
const architectureIds=new Set(catalog.lessons.filter(lesson=>lesson.moduleId==='m04').map(lesson=>lesson.id))
const architectureQuestionCount=catalog.questions.filter(question=>architectureIds.has(question.lessonId)).length

test('architecture interview uses module questions and saves an attempt', async ({ page }) => {
  await page.goto('/modules/m04/interview')
  await expect(page.getByText(/Подборка ограничена текущим учебным модулем/)).toBeVisible()
  await expect(page.getByText(`Доступно в подборке — ${architectureQuestionCount}`,{exact:true})).toBeVisible()
  await page.getByRole('button', { name: 'Начать собеседование' }).click()
  for (let index = 0; index < 3; index += 1) {
    await page.getByLabel('Ваш ответ').fill(`Ответ по архитектурному вопросу ${index + 1}: обозначу условие, риск и проверяемое доказательство.`)
    await page.getByRole('button', { name: index === 2 ? 'Завершить ответы' : 'Следующий вопрос' }).click()
  }
  await page.getByLabel('Самооценка ответа').nth(0).selectOption('4')
  await page.getByLabel('Самооценка ответа').nth(1).selectOption('4')
  await page.getByLabel('Самооценка ответа').nth(2).selectOption('4')
  await page.getByRole('button', { name: 'Сохранить результат' }).click()
  await expect(page.getByRole('status')).toContainText('Результат собеседования сохранён')
  const entries = await page.evaluate(() => JSON.parse(localStorage.getItem('devacademy.progress') || '{}').interviews[0].entries)
  expect(entries).toHaveLength(3)
  expect(entries.every((entry: { id:string }) => entry.id.startsWith('arch'))).toBe(true)
})
