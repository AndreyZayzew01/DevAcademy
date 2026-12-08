# Testing Bank — контракт v1.0.0

## Запуск и разделение данных

Требуется Node.js 24.22+. `npm run bank:start` запускает встроенный Node HTTP server на **127.0.0.1:4010** с `.bank-data/reference.sqlite`. Фронтенд: `npm run dev`, затем `/modules/m06/api-lab`. Swagger UI: `http://127.0.0.1:4010/docs`, OpenAPI JSON: `/openapi.json`. Swagger assets обслуживаются локально из npm; CDN не нужен.

В PowerShell для test support задайте `$env:BANK_TEST_KEY='local-training-key'` до запуска. Для второго процесса выберите `$env:BANK_MODE='bug-hunt'`: порт 4011 и отдельная `.bank-data/bug-hunt.sqlite`. На каждой среде test support может создать отдельную in-memory сессию в выбранном Reference/Bug Hunt режиме. Все defect hooks проверяют режим этой сессии. Основной сервер слушает только loopback.

Обычный запуск не сбрасывает базу. Новая схема дополняет прежнюю таблицу счетов полями status/version/createdAt; ID и балансы сохраняются. Пользовательский профиль платформы хранится отдельно в браузере (V6); SQLite-файлы не входят в его backup. Тесты используют in-memory SQLite и случайные порты, рабочая база ими не изменяется.

## Правила и единицы

Все сущности вымышлены. Деньги — **целые копейки RUB**, без комиссии. Seed: A001 alice 1 000 000 коп., A003 alice 200 000 коп., B002 bob 300 000 коп. `balance` — integer; `status=active|blocked`; `version` увеличивается после успешного перевода. Начальный createdAt seed/migration фиксирован.

| Requirement | Обязательство |
|---|---|
| BANK-AMOUNT-01 | amount — integer [10000,15000000]; coercion строк запрещён |
| BANK-OWNER-01 | Списание со своего активного счёта; иной active получатель существует; свой перевод запрещён |
| BANK-BALANCE-01 | Недостаток средств/overflow отклоняются; сумма балансов сохраняется |
| BANK-ATOMIC-01 | Debit, credit, transfer, audit и idempotency record commit/rollback вместе |
| BANK-IDEM-01 | Key scoped на actor, обязателен; canonical from/to/amount fingerprint; первый 201, replay 200 с тем же ID, изменённый payload 409 |
| BANK-AUTH-01 | Opaque bearer token TTL 1 час; refresh ротирует и отзывает старый; logout отзывает token |
| BANK-PAGE-01 | Stable ordering с id tie-breaker; offset/limit или строковый offset cursor на неизменном snapshot |
| BANK-JOB-01 | pending → processing → completed; cancel до terminal, повтор terminal cancel — 409 |
| BANK-RATE-01 | Максимум 120 authenticated requests на actor за 60s в одной lab session; сверх — 429 RATE_LIMIT |

Idempotency TTL в учебном v1 не ограничен. Надёжность между независимыми внешними сервисами/брокерами не моделируется. SQLite BEGIN IMMEDIATE сериализует writers: тест Promise.all доказывает инвариант выбранной реализации, а отдельная Race Simulation демонстрирует намеренное stale-write расписание.

## Authentication и матрица ролей

POST `/api/v1/auth/login` с `{"username":"alice","password":"demo-only"}` возвращает accessToken/expiresAt. Встроенные пользователи: alice, bob, admin. Все credentials synthetic. active пользователь, созданный admin, также входит с demo-only. viewer не может создавать перевод; operator дополнительно должен владеть счётом. admin управляет пользователями и может читать все счета. Зарезервированные usernames и дубли запрещены.

GET `/api/v1/auth/me`; POST `/api/v1/auth/refresh` и `/logout` с `{}` и bearer token. Изменение роли custom user проверяется на каждой mutation. Чужой счёт — 404 без DTO, отсутствие/expiry token — 401. Users API только admin (остальные 403).

## Endpoints

| Группа | Операции |
|---|---|
| Users | GET/POST `/api/v1/users`; GET/PATCH `/api/v1/users/{id}` |
| Accounts | GET `/api/v1/accounts`; GET `/api/v1/accounts/{id}`; GET `/{id}/balance`; GET `/{id}/transactions` |
| Transfers | POST/GET `/api/v1/transfers`; GET `/api/v1/transfers/{id}` |
| Tasks | GET/POST `/api/v1/tasks`; GET/PUT/PATCH/DELETE `/api/v1/tasks/{id}` |
| Jobs | POST/GET `/api/v1/jobs`; GET `/api/v1/jobs/{id}`; POST `/{id}/cancel` |
| Contracts | POST `/api/v1/schema/validate`; GET `/openapi.json`; GET `/docs` |
| Health | GET `/health` |

Transfer body: `{"fromAccountId":"A001","toAccountId":"B002","amount":10000}` и header `Idempotency-Key`. Успех: id/fromAccountId/toAccountId/amount/createdAt/currency/fee/status; actor/key наружу не возвращаются. История — операции инициатора; чужие детали недоступны. Счета списком ограничены владельцем. Users — metadata username/email/role/status; email только `@example.test`. Tasks принадлежат actor: title непустой ≤160 символов и completed boolean; PUT требует оба поля, PATCH объединяет. DELETE — 204 и последующее чтение 404. Jobs принимают только `{"type":"statement"}`; result генерируется локально, внешних файлов/платежей нет.

Списки tasks/users/jobs/transfers поддерживают offset≥0, limit 1..100, cursor (строковый offset), sort=id|amount|createdAt|title, direction=asc|desc, status, search, minAmount. Неизвестные параметры и невалидные значения дают 422. `nextCursor=null` после последней страницы. При изменении набора между страницами offset не гарантирует snapshot-consistency — в практике фиксируйте набор.

## Test support — только явная учебная сессия

Все запросы требуют `X-Test-Key` со значением BANK_TEST_KEY. Без env ключа endpoint выключен (403). Кроме создания, требуется `X-Lab-Session`. Эти маршруты не исполняют SQL или пользовательский код.

| Маршрут | Условие/действие |
|---|---|
| POST `/test-support/sessions` | `{ "mode":"reference" }` или bug-hunt; вернёт sessionId, новая in-memory SQLite; лимит 20 |
| DELETE `/test-support/sessions` | Закрыть только выбранную сессию и освободить слот |
| POST `/test-support/reset` | `{}`; пересоздать только выбранную сессию, tokens отозваны, необходимо войти снова |
| POST `/test-support/seed` | `{ "count":11 }`; добавить 1..100 synthetic tasks alice |
| POST `/test-support/account` | `{ "id":"A001","balance":30000000,"status":"active" }`; fixture только существующего счёта изолированной сессии, balance≤100000000 |
| POST `/test-support/clock` | `{ "seconds":2 }`; 0..86400, продвинуть время, обработать jobs; ≥2s от createdAt завершает statement |
| POST `/test-support/failure` | `{ "afterDebit":true }`; контролируемый отказ, отключение false |
| POST `/test-support/fault` | `{ "id":"BUG-IDEM-001" }`; только Bug Hunt, одна независимо выбранная ошибка |
| GET `/test-support/state` | Safe account balances, transfer IDs/amounts и audit; не credentials |

Сессию передавайте в **каждом** обычном HTTP-запросе, включая login. Reset не затрагивает root SQLite и чужие сессии. Перезапуск сервера завершает in-memory сессии. Clock добавляет смещение к серверному времени; jobs переходят только при явном вызове clock (не при чтении или по реальному таймеру).

## Ошибки и ограничения

JSON error contract: `{"code":"INVALID_TRANSFER"}`; это собственный учебный формат, не RFC 9457 Problem Details. 400 invalid JSON, 401 auth, 403 permissions/support, 404 resource, 409 state/key conflict, 413 body>64 KiB, 415 Content-Type, 422 validation, 429 rate, 503 injected fault. SQL/stack не возвращаются.

Ajv использует JSON Schema 2020-12, без coercion, только локальные refs, schema≤20 KB, instance≤30 KB, depth≤20. Большой и внешний `$ref` отклоняются. Validation проверяет структуру, а не расчёт баланса. Browser показывает доступные браузеру headers; duration измеряется до полного чтения body, sizes — UTF-8 тело без оценки transport overhead. Автоматического fallback на Simulation нет.

Каталог дефектов и expected/actual: `src/domain/api-bugs.ts` (9 сценариев). В интерфейсе сначала самостоятельная работа, затем явное раскрытие эталона; hint log не считается нахождением. `server/bug-regression.node.ts` содержит regression oracle каждой задачи и negative control Reference. Другие 21 вариант из рекомендованного списка не добавлены: это рекомендации ТЗ, а не заявленные реализованные задачи.

## Проверки и локальная автоматизация

```sh
npm run bank:typecheck
npm run bank:test
npm run bank:test:api
npm run validate:content
npm test
npm run build
npm run test:e2e -- --workers=1
```

APIRequestContext tests поднимают собственный ephemeral HTTP server и проверяют статусы, identity replay, оба баланса и одну историю. Browser bank suite запускает отдельный in-memory server 4010; освободите этот порт перед запуском. UI код хранится текстом и не исполняется; реальная практика пишется в server/api-tests или самостоятельном локальном тестовом проекте.

Источники: [Node SQLite](https://nodejs.org/api/sqlite.html), [SQLite transaction](https://www.sqlite.org/lang_transaction.html), [OpenAPI 3.1.1](https://spec.openapis.org/oas/v3.1.1.html), [JSON Schema](https://json-schema.org/draft/2020-12/json-schema-validation), [Ajv](https://ajv.js.org/json-schema.html), [Playwright](https://playwright.dev/docs/api-testing).
