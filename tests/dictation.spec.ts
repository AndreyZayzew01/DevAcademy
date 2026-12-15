import { test, expect } from '@playwright/test'

test('Диктовка дополняет решение без повторов и принимает последнюю фразу при остановке', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.addInitScript(() => {
    class Recognition {
      lang = ''
      onstart!: () => void
      onend!: () => void
      onresult!: (event: unknown) => void
      start() {
        if (this.lang !== 'ru-RU') throw Error('Неверный язык')
        this.onstart()
        this.emit(false)
      }
      emit(done: boolean) {
        this.onresult({ results: [
          { isFinal: true, 0: { transcript: 'первая' } },
          { isFinal: done, 0: { transcript: 'вторая' } },
        ] })
      }
      stop() { this.emit(true); this.onend() }
    }
    Object.assign(window, { SpeechRecognition: Recognition })
  })
  await page.goto('/practice?id=f01-v2-question')
  const field = page.getByLabel('Ваше решение', { exact: true })
  await field.fill('Начало')
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Диктовать' }).click()
  await expect(field).toHaveValue('Начало первая')
  await field.fill('Правка первая')
  await page.getByRole('button', { name: 'Остановить' }).click()
  await expect(field).toHaveValue('Правка первая вторая')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('Переход в заметки останавливает микрофон, отказ в доступе сохраняет ручной ввод', async ({ page }) => {
  await page.addInitScript(() => {
    let started = false
    class Recognition {
      onstart!: () => void
      onerror!: (event: { error: string }) => void
      start() {
        if (started) this.onerror({ error: 'not-allowed' })
        else this.onstart()
        started = true
      }
      abort() { document.body.dataset.aborted = 'yes' }
    }
    Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: Recognition })
  })
  await page.goto('/lessons/l02?tab=questions')
  page.once('dialog', dialog => dialog.accept())
  const mic = page.getByRole('button', { name: 'Диктовать' }).first()
  await mic.click()
  await page.getByRole('button', { name: 'Личные заметки' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-aborted', 'yes')
  await mic.click()
  await expect(page.getByText(/Разрешите доступ к микрофону/)).toBeVisible()
  await page.getByLabel('Ваш конспект').fill('Заметка')
  await expect(page.getByLabel('Ваш конспект')).toHaveValue('Заметка')
})

test('Без распознавания речи ответ можно продолжить вручную', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined })
  })
  await page.goto('/practice?id=f01-v2-question')
  const field = page.getByLabel('Ваше решение', { exact: true })
  await field.fill('Начало')
  await page.getByRole('button', { name: 'Диктовать' }).click()
  await expect(page.getByText(/Браузер не поддерживает диктовку/)).toBeVisible()
  await expect(field).toHaveValue('Начало')
  await expect(field).toBeEditable()
})
