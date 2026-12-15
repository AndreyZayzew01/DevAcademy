import { test, expect } from '@playwright/test'

test('редактирование описания из карточки проверяет владельца и сохраняет только текст задачи', async ({ page }) => {
  const taskId = 'f02-v2-check-report'
  const description = 'Укажите, какие результаты уже известны и каких доказательств не хватает.'
  const api = 'https://api.github.com'
  let owner = false
  let writes = 0

  await page.route(api + '/user', route => route.fulfill({
    json: { login: owner ? 'AndreyZayzew01' : 'reader' },
  }))
  await page.route(api + '/repos/AndreyZayzew01/DevAcademy/contents/src/content/task-description-overrides.json*', async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: { sha: 'file-version', encoding: 'base64', content: 'e30=' } })
      return
    }
    const request = route.request().postDataJSON()
    expect(request.branch).toBe('main')
    expect(request.sha).toBe('file-version')
    expect(JSON.parse(Buffer.from(request.content, 'base64').toString('utf8'))).toEqual({ [taskId]: description })
    writes++
    await route.fulfill({ status: 200, json: {} })
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/practice?id=' + taskId)
  const card = page.locator('article.study-work')
  const bookmark = card.getByRole('button', { name: /Добавить в избранное/ })
  const pencil = card.getByRole('button', { name: 'Редактировать', exact: true })
  await expect(pencil).toHaveAttribute('title', 'Редактировать')
  expect((await pencil.boundingBox())!.y).toBeGreaterThan((await bookmark.boundingBox())!.y)

  await pencil.click()
  const editor = card.getByRole('textbox', { name: 'Описание задачи' })
  await expect(editor).toHaveValue(/Перепишите структуру отчёта/)
  await editor.fill('Черновик для отмены')
  await card.getByRole('button', { name: 'Отмена' }).click()
  await expect(card.getByText(/Перепишите структуру отчёта/)).toBeVisible()

  await pencil.click()
  await editor.fill(description)
  const token = card.getByLabel('Токен GitHub', { exact: true })
  const submit = card.getByRole('button', { name: 'Сохранить и опубликовать' })
  await token.fill('github_pat_test_token')
  await submit.click()
  await expect(card.getByRole('alert')).toContainText('Только владелец')
  expect(writes).toBe(0)

  owner = true
  await token.fill('github_pat_test_token')
  await submit.click()
  await expect(card.getByText(description, { exact: true })).toBeVisible()
  await expect(card.getByText(/Сборка GitHub Pages запущена/)).toBeVisible()
  expect(writes).toBe(1)
})
