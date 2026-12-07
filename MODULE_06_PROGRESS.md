# Этап 7 — REST API и API-тестирование

## Состояние на 2026-12-07

Этап находится в реализации. Выполнена первая рабочая вертикаль Testing Bank; полный модуль ещё не завершён.

## Аудит и решение

Прочитаны AGENTS.md, docs/content.md, package.json, текущие маршруты, Network Lab и типы профиля. Серверной части не было. Существующие уроки и идентификаторы не изменены. Выбран отдельный Node.js TypeScript backend на встроенных HTTP/SQLite API без дополнительных runtime зависимостей. Runtime сервера — Node 24.22+, фактически доступен 24.22.1. Данные банка не смешиваются с V5 профилем платформы.

## Реализовано

- `server/bank.ts`: SQLite accounts/transfers/sessions/idempotency, seed только пустой базы, integer копейки, scope ключа на пользователя, одинаковый повтор 200, первый 201, изменённый payload 409.
- Проверка принадлежности счёта, суммы/типа/диапазона, наличия получателя и достаточности средств. BEGIN IMMEDIATE, guarded debit и общий commit/rollback обеспечивают атомарность.
- `server/app.ts`: реальный HTTP, JSON/error contracts, лимит body 64 KiB, локальный CORS allowlist, отсутствие внутренних SQL/stack в ответах.
- `server/start.ts`: только loopback, отдельные SQLite-файлы и порты Reference 4010 / Bug Hunt 4011. Обычный запуск не сбрасывает данные.
- Login, me, list/get accounts, list/create transfers, health.
- BUG-IDEM-001: изолированная среда Bug Hunt повторяет перевод при том же ключе. Негативный контроль сравнивает её с Reference.
- `src/study/ApiLab.tsx`: первый настоящий HTTP-клиент с фиксированным локальным baseURL, login, чтением счетов/истории и отправкой перевода; raw token только в памяти. Duration измеряется до полного чтения тела, отсутствие запроса не заменяется фиктивными метриками.
- Маршрут `/modules/m06/api-lab`, ссылка из m06, инструкции в `server/README.md`, `.bank-data/` исключена из git.

## Проверки

- `npm run bank:test`: 3/3 прошли. HTTP test на случайном loopback порту, replay/conflict/ownership/валидация/rollback, конкурентный расход баланса, воспроизведение дефекта отдельно от Reference. Базы тестов in-memory, рабочие файлы не затрагиваются.
- `npm run bank:typecheck`: strict TypeScript прошёл (отдельная серверная конфигурация без DOM).
- `npm test -- --reporter=dot`: 37 файлов, 143 теста прошли.
- `npm run validate:content`: 7 файлов, 19 тестов прошли.
- `npm run build`: TypeScript/Vite прошли; прежние предупреждения Zod и размера чанка сохраняются.
- `npx playwright test tests/api-lab.spec.ts --workers=1`: 1/1 прошёл; проверены прямой маршрут, выбор среды и отсутствие запроса при открытии.
- `npm run bank:test:api`: 1/1 Playwright APIRequestContext тест прошёл на реальном HTTP с изолированной SQLite.
- `npm run test:e2e -- --workers=1`: полный прогон 44/44 прошёл (1.6 минуты), включая регрессию прежнего профиля/QA Workspace/Architecture/Network Lab.

## Не выполнено

30 тем/практика/интервью; полная спецификация и все endpoint-группы; refresh/logout, expiry lifecycle, CRUD, jobs, audit, pagination/filter/sort, reset/seed API; JSON Schema/OpenAPI/Swagger; остальные Bug Hunt дефекты; Assertions/Contract Diff/Data Manager; сохранение коллекций и результатов API Lab; эталонные Playwright API tests; итоговый экзамен; передача evidence в QA/Architecture/Network Labs.

## Продолжение 2026-12-07 — Backend, контракты и курс

Список выше описывает состояние предыдущей сессии. При повторном аудите эти задачи реализованы:

- `server/resources.ts`: typed resource access, user metadata administration, tasks CRUD, jobs, deterministic ordering/filter/search/offset/cursor. Cursor явно документирован как offset на неизменной выборке.
- `server/app.ts`: refresh/logout, accounts balance/transactions, transfer details, users/tasks/jobs, защищённые test-support сессии/seed/reset/clock/fault/state. Test support выключен без BANK_TEST_KEY; root reset запрещён; отдельные in-memory базы на сессию, лимит 20.
- OpenAPI 3.1.1 `/openapi.json`, локальный Swagger UI `/docs` из npm assets, без CDN. Ajv 2020-12 validation на сервере, ограничения размера/глубины и запрет внешних refs.
- 30 новых Markdown-уроков api01–api30, 180 задач (в том числе объективные), 180 вопросов; старые IDs не менялись. `records.ts` — предметные условия и источники, Markdown генерируется проверяемым скриптом.
- 9 независимо включаемых дефектов с requirement IDs, сценарием, причиной, expected/actual; регрессионный oracle каждого проходит Reference и обнаруживает Bug Hunt.
- API Workbench: реальный HTTP и preview через существующий HTTP builder, коллекции/черновики/история через действующий профильный адаптер, safe dotted assertions и Playwright export, schema validator, diff, data manager, Bug Hunt reports/hints; интеграция evidence с QA/Architecture/Network Labs.
- Профиль остаётся V5: новые API snapshots используют существующий bounded adapter `networkingLab.experiments` с `api-*` kind, без изменения схемы и старых данных. Tokens/test-support keys не сохраняются. Открытые отчёты помечаются manual-unverified.

### Проверки этой части

- `npm run bank:typecheck`: прошёл.
- `npm run bank:test`: 16/16, включая все 9 negative controls, HTTP lifecycle/изоляцию/reset и Ajv.
- `npm run validate:content`: 19/19.
- `npm run build`: прошёл; прежние warnings Zod и увеличенный content chunk.

### Текущий следующий шаг

Добавить итоговый экзамен и обзор навыков, восстановление сохранённых assertions, полный API/UI E2E workflow и контрактные тесты; завершить документацию и финальную регрессию. Сводный статус этапа пока «в работе».

## Следующий шаг

Добавить документированный reset/seed для изолированных тестовых наборов; расширить базовую теорию и OpenAPI, затем остальные endpoint-группы. Эталон APIRequestContext уже добавлен и прошёл: конкурентный одинаковый key даёт один ID, статусы 200/201, один debit/credit и одну запись истории. Public transfer DTO не возвращает actor/key. Не считать первый вертикальный сценарий полным этапом 7.
