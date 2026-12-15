import { test, expect } from '@playwright/test'

for (const width of [375, 1440]) {
  test(`Возврат из заметок к вопросу на ширине ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 })
    await page.goto('/lessons/l02?tab=questions')
    const nav = page.getByRole('navigation', { name: 'Разделы урока' })
    const answer = page.getByRole('textbox', { name: 'Ваш ответ' }).nth(4)
    await answer.fill('Черновик ответа')
    await answer.evaluate(el => el.scrollIntoView({ block: 'center' }))
    const top = await page.evaluate(() => window.scrollY)
    expect(top).toBeGreaterThan(500)
    const rect = await nav.boundingBox()
    expect(rect!.y).toBe(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-height'))))
    expect((await page.locator('.study-lesson-progress').boundingBox())!.y).toBeGreaterThanOrEqual(rect!.y + rect!.height)
    // Click where the sticky tab is displayed, without Playwright scrolling it into view first.
    const notes = await nav.getByText('Личные заметки').boundingBox()
    await page.mouse.click(notes!.x + notes!.width / 2, notes!.y + notes!.height / 2)
    await page.getByLabel('Ваш конспект').fill('Важное')
    await page.getByRole('button', { name: 'Сохранить заметку' }).click()
    await nav.getByText('Вопросы').click()
    await expect(answer).toHaveValue('Черновик ответа')
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top)
    await page.goBack()
    await expect(page.getByLabel('Ваш конспект')).toHaveValue('Важное')
    await page.goForward()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top)
  })
}
