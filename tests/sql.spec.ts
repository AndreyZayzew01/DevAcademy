import { test, expect, type Page } from '@playwright/test'
import { profile } from './qa102-profile'
const path = '/playground/sql'
const answers = [
  'WITH list AS (SELECT * FROM clients) SELECT id, name FROM list',
  'SELECT id customer_id, name customer_name FROM clients',
  "SELECT id, amount FROM transfers WHERE 1000 < amount AND status='done'",
  'SELECT id, created_at FROM transfers ORDER BY 2 DESC,1 DESC FETCH FIRST 3 ROWS ONLY',
  'SELECT id, name FROM users u WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id=u.id)',
  "SELECT a.id, COALESCE(s.total,0) FROM accounts a LEFT JOIN (SELECT account_id, SUM(amount) total FROM transfers WHERE status='done' GROUP BY account_id) s ON a.id=s.account_id WHERE a.currency='RUB'",
]
async function type(p: Page, sql: string) {
  const ed = p.locator('.cm-content')
  await ed.click()
  await ed.press('ControlOrMeta+a')
  await p.keyboard.insertText(sql)
}
async function ready(p: Page) {
  await expect(p.locator('.sql-status')).toHaveText('База готова', { timeout: 45000 })
}
const shot = async (p: Page, name: string) => {
  if (process.env.SQL_SHOTS) {
    await p.evaluate(() => window.scrollTo(0, 0))
    await p.waitForTimeout(200)
    await p.screenshot({ path: 'docs/sql-11.3/' + name + '.png', fullPage: true })
  }
}
test('SQL · шесть альтернатив, диагностика, изоляция, история и адаптивность', async ({
  page: p,
}) => {
  test.setTimeout(150000)
  const files: string[] = []
  p.on('request', (r) => files.push(r.url()))
  await p.goto('/')
  await p.waitForLoadState('networkidle')
  expect(files.some((x) => /pglite|codemirror|initdb|features\/sql/i.test(x))).toBe(false)
  const data = JSON.stringify({ ...profile(), theme: 'light' })
  await p.evaluate((s) => localStorage.setItem('devacademy.progress', s), data)
  await p.goto(path)
  await p.locator('.cm-content').waitFor()
  await shot(p, '01-start')
  await ready(p)
  const qa = () => p.evaluate(() => localStorage.getItem('devacademy.progress'))
  expect(await qa()).toBe(data)
  const btn = (name: string) => p.getByRole('button', { name, exact: true })
  const feedback = p.locator('article[aria-live] .sql-info')
  await p.locator('summary').first().click()
  await shot(p, '02-data')
  await p.locator('summary').first().click()
  await type(p, 'SELEKT 1')
  await p.keyboard.press('ControlOrMeta+Enter')
  await expect(feedback).toContainText('Синтаксическая')
  await shot(p, '05-error')
  await type(p, 'SELECT id,name FROM clients LIMIT 1')
  await p.keyboard.press('ControlOrMeta+Shift+Enter')
  await expect(feedback).toContainText('Отсутствуют')
  await shot(p, '06-wrong')
  await btn('Подсказка 1/3').click()
  await shot(p, '07-hint')
  await btn('Показать решение').click()
  await expect(p.locator('.sql-lab pre').first()).toContainText('SELECT')
  await btn('Скрыть решение').click()
  await type(p, 'SELECT id,name FROM clients UNION ALL SELECT id,name FROM clients')
  await btn('Проверить решение').click()
  await expect(feedback).toContainText('дубликаты')
  for (const [i, sql] of answers.entries()) {
    await p.getByLabel('Задание', { exact: true }).selectOption(String(i))
    await type(p, sql)
    if (!i) await shot(p, '03-editor')
    await btn('Проверить решение').click()
    await expect(feedback).toContainText('успешно проверено', { timeout: 10000 })
    if (!i) {
      await expect(feedback).toContainText('после просмотра')
      await shot(p, '04-pass')
    }
  }
  await p.getByLabel('Задание', { exact: true }).selectOption('0')
  await p.reload()
  await ready(p)
  await expect(p.locator('.cm-content')).toContainText('WITH list')
  await p.getByText(/История попыток \(/).click()
  await shot(p, '08-history')
  await btn('В редактор').last().click()
  await expect(p.locator('.cm-content')).toContainText('SELEKT')
  await btn('Сбросить учебную базу').click()
  await ready(p)
  expect(await qa()).toBe(data)
  await btn('Включить тёмную тему').click()
  await shot(p, '09-dark')
  await p.setViewportSize({ width: 375, height: 810 })
  await type(p, 'SELECT id, name\nFROM clients;')
  await shot(p, '10-mobile')
  for (const width of [320, 375, 768, 1100, 1366]) {
    await p.setViewportSize({ width, height: 810 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})
test('SQL · отмена, смена задания и перезапуск после сбоя', async ({ page: p }) => {
  test.setTimeout(180000)
  await p.goto(path)
  await ready(p)
  const long = 'SELECT pg_sleep(12)'
  await type(p, long)
  const run = p.getByRole('button', { name: 'Выполнить', exact: true })
  await run.click()
  await p.getByText('Остановить', { exact: true }).click()
  await expect(p.getByText('Выполнение отменено.')).toBeVisible()
  await ready(p)
  await expect(p.locator('.cm-content')).toContainText(long)
  await run.click()
  await p.getByLabel('Задание', { exact: true }).selectOption('4')
  await ready(p)
  await expect(p.locator('.cm-content')).toContainText('users')
  await run.click()
  await expect(p.getByText(/Запрос выполнен без/)).toBeVisible()
  await type(p, long)
  await run.click()
  await expect(p.getByText(/Превышено время/)).toBeVisible({ timeout: 12000 })
  await ready(p)
  await p.route('**/*wasm*', (r) => r.abort())
  await p.getByText('Сбросить учебную базу').click()
  await expect(p.locator('.sql-status')).toContainText('Ручной режим', { timeout: 65000 })
  await p.unrouteAll()
  await p.getByText('Повторить загрузку').click()
  await ready(p)
  await expect(p.locator('.cm-content')).toContainText(long)
})

test('SQL · ошибка Worker после запуска и исчерпанная квота не стирают текст', async ({ page }) => {
  test.setTimeout(100000)
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('sql-playground.')) throw new DOMException('quota', 'QuotaExceededError')
      set.call(this, key, value)
    }
    const Original = window.Worker
    window.Worker = class extends Original {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options)
        window.addEventListener('simulate-sql-crash', () => this.dispatchEvent(new Event('error')), {
          once: true,
        })
      }
    }
  })
  await page.goto(path)
  await ready(page)
  await type(page, 'SELECT id, name FROM clients')
  await expect(page.getByText(/Не удалось сохранить данные в браузере/)).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('simulate-sql-crash')))
  await expect(page.locator('.sql-status')).toContainText('Ручной режим')
  await expect(page.getByText('Проверить решение', { exact: true })).toBeDisabled()
  await page.getByText('Повторить загрузку').click()
  await ready(page)
  await page.getByText('Проверить решение', { exact: true }).click()
  await expect(page.getByText(/Решение успешно проверено/)).toBeVisible()
})
