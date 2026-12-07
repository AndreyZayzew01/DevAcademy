## Автоматизируйте точку риска, а не просто протокол

API test и browser UI test отвечают на разные вопросы. **Playwright APIRequestContext** отправляет прямые HTTP запросы и подходит для setup/contract/сервисных проверок. **page.route / browser fetch** тестирует поведение страницы при реальном или синтетическом browser response. Перехват не доказывает доступность backend или CORS-интеграцию.

### Fetch: HTTP failure отдельно от network failure

```ts
async function loadTransfer(id: string) {
  try {
    const response = await fetch(`/api/transfers/${encodeURIComponent(id)}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) {
      const detail = await response.text()
      throw new Error(`HTTP ${response.status}: ${detail.slice(0, 300)}`)
    }
    return await response.json()
  } catch (error) {
    // HTTP non-2xx reaches this branch only because code above throws.
    // Native fetch rejection/AbortError has a different origin.
    throw error
  }
}
```

Native `fetch` обычно fulfilled с `Response` для HTTP 404/500; проверьте `ok/status`. DNS/connect/CORS/abort errors могут reject Promise, а CORS response часто доступен странице только как сетевой отказ. JSON parsing — отдельная операция, которая тоже может упасть.

### Playwright: дождитесь конкретного ответа

```ts
const responsePromise = page.waitForResponse((response) => {
  const request = response.request()
  return new URL(response.url()).pathname === '/api/settings'
    && request.method() === 'PUT'
})
await page.getByRole('button', { name: 'Сохранить' }).click()
const response = await responsePromise
expect(response.status()).toBe(200)
await expect(page.getByRole('status')).toHaveText('Настройки сохранены')
```

Подписка создаётся до клика, чтобы не пропустить быстрый ответ. Status assertion отделена от видимого UI. Добавьте конечную проверку сохранённого состояния, если сценарий требует доказать commit.

Для error-state можно перехватить сеть:

```ts
await page.route('**/api/settings', (route) =>
  route.fulfill({ status: 503, json: { code: 'maintenance' } }),
)
await page.getByRole('button', { name: 'Сохранить' }).click()
await expect(page.getByRole('alert')).toContainText('повторите позже')
```

Такой route проверяет frontend reaction на указанное synthetic response, но не backend maintenance contract. Не используйте фиксированный `waitForTimeout`; ждите response или наблюдаемое состояние с bounded timeout. Убирайте route/context state для независимости tests.

Источник: [Playwright API testing](https://playwright.dev/docs/api-testing) · [Playwright Network](https://playwright.dev/docs/network) · [WHATWG Fetch](https://fetch.spec.whatwg.org/).
