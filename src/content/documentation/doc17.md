## Автотест может быть исполняемой спецификацией — с ограничениями

Автотест документирует поведение, если его название, данные, шаги и assertions читаемы, а expected result связан с согласованным требованием. Он не всегда заменяет ручную документацию: тест может скрыть бизнес-смысл в helper, покрыть только один путь или не объяснить, какое свидетельство нужно релизной команде.

Храните Test Case ID и requirement/bug links в metadata, tags/annotations и description. В Jest читабельный `describe` и `test.each` связывают кейсы с данными. В Playwright можно группировать `test.describe`, указывать `test.step`, tags и `testInfo.attach` для evidence. Прикрепляйте только очищенные артефакты: trace, лог, скриншот и видео могут содержать персональные данные или секреты.

```typescript
test('DOC-LOGIN-01: покупатель входит в свой аккаунт', async ({ page }) => {
  await test.step('Открыть форму и войти тестовой учётной записью', async () => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('buyer-demo@example.test')
    await page.getByLabel('Пароль').fill('example-only')
    await page.getByRole('button', { name: 'Войти' }).click()
  })
  await expect(page.getByRole('heading', { name: 'Мои заказы' })).toBeVisible()
})
```

Это пример структуры, селекторы/учётные данные условные. CI передаёт результаты в Allure или TMS; report следует связывать с build и средой. Имя теста помогает найти бизнес-правило, но не доказывает корректность assertions.

Разделяйте слишком большой E2E-тест по наблюдаемым рискам. Параметризация удобна, если каждая строка имеет независимое ожидаемое значение; не вычисляйте oracle тем же кодом, который тестируете. При падении отчёт должен показать шаги, фактические данные и безопасный trace.

**Шпаргалка:** Arrange → Act → Assert или Given → When → Then; ID/теги дают связь, а документация дополняет то, что код не объясняет.

Источники: [Jest API](https://jestjs.io/docs/api), [Playwright annotations](https://playwright.dev/docs/test-annotations), [Playwright Test API](https://playwright.dev/docs/api/class-test), [attachments](https://playwright.dev/docs/api/class-teststepinfo).
## Связь ручной проверки и автоматизации

```diagram
Ручной анализ риска и устойчивое требование
Test Case с ожидаемым бизнес-результатом и стабильным ID
Автотест в репозитории проверяет тот же инвариант
CI запускает тест на commit/build и сохраняет артефакты
TMS / отчёт связывает ID, версию, результат и дефект
```
