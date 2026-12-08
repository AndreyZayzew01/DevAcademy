# Этап 7 — REST API и API-тестирование

## Состояние на 2026-12-07

Этап завершён. История ниже сохраняет результаты предыдущей сессии и последовательных проверок; актуальный итог находится в разделе «Итог этапа 7».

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

## Незавершённые задачи на начало этой сессии (историческая запись)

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

## Продолжение — аттестация и профиль V6

- Экзамен: 30 объективных вопросов и 8 открытых кейсов с рубрикой, сохраняется через существующий механизм снимков exam; прежний NetworkExam переиспользован с параметрами без смены его банка/ID.
- Собеседование m06 выбирает только 180 вопросов курса. `/modules/m06/project` показывает практический проект, навыки, объективные результаты отдельно от самопроверки и теории.
- Коллекции/код/assertions перенесены в отдельное bounded `apiWorkspace.collections` V6 (до 50), чтобы трафик истории не вытеснял черновики. Добавлены миграции V1–V5, старые snapshots и профиль сохраняются. Ошибочные JSON/oversized данные отклоняются Zod.
- У ApiTools восстановление Assertions происходит из выбранной сохранённой коллекции. Tokens/test keys не пишутся в профиль. History/reports остаются отдельными ограниченными событиями; ручной отчёт не засчитывается как objective.
- Реальные HTTP-эксперименты: idempotency, atomicity, pagination, authorization и jobs; они работают только в явно выбранной isolated session, сохраняют фактический pass/fail. Race Lab — отдельная детерминированная simulation с observable stale-write schedule и version guard.
- Расширены ограничения банка: active accounts, safe integer receiving balance, версионирование счетов, audit transfer в той же транзакции, rate limit 120 auth requests/actor/minute, защищённые account fixtures и освобождение isolated sessions.
- При росте каталога выявлен воспроизводимый timeout страницы вопросов из-за рендера всех записей. Исправлено ограничением выдачи 50 элементов с «Показать ещё», поиск/random продолжают работать по всему filtered набору; локальный регресс Study.test 6/6 прошёл.
- Server проверки: 18/18, включая JSON Schema vs фактические Account/Transfer DTO, границы денег и RBAC custom users. Playwright bank config: 2/2, включая настоящий browser workflow со всеми 5 HTTP-экспериментами, сохранение коллекции после reload и Ajv valid/invalid.

Следующий шаг: документация окончательного контракта и полный регресс content/unit/build/E2E на V6. Не объявлять завершение до итоговых результатов.

## Итог этапа 7

Все внутренние этапы A–J выполнены. Реализация расширила существующую платформу: старые lesson IDs и данные не удалены, серверная область отделена от учебного профиля.

### Образовательная часть

30 тем api01–api30: основы/виды API, REST/resources/CRUD, параметры и endpoints, contracts/schema/валидация/errors, positive/negative, pagination/filter/sort/versioning, auth/security, idempotency/atomicity/concurrency/jobs, side effects/consumer contracts/mocks/data, Fetch/Playwright/test architecture и банковский проект. 180 практик и 180 интервью-вопросов. Форматы практики: contract, test-cases, bug-report, api-test, strategy и объективный single. Источники лежат в Markdown рядом с материалом.

Экзамен — 30 объективных вопросов и 8 открытых кейсов с самооценкой; attempts сохраняют снимки задания. Собеседование scoped на m06. Страница проекта показывает объективные результаты, самооценку и теорию раздельно.

### Реализованный продукт

- Backend: Node HTTP + SQLite, TypeScript; integer RUB kopecks, 10000..15000000; ownership/role, active status, safe integer balances, transactional debit/credit/transfer/audit/idempotency. Сессии opaque bearer с expiry/refresh/logout, rate limiting.
- Все endpoint-группы ТЗ: auth, users, accounts/balance/transactions, transfers/details, tasks CRUD, jobs/cancel, health. Table schemas/migrations дополняют рабочую базу, не сбрасывая записи.
- Изолированные test-support sessions, seed/reset/account fixtures, virtual clock, failure injection, state inspector, session release. Без BANK_TEST_KEY они выключены; root reset запрещён.
- OpenAPI 3.1.1 и локальный Swagger UI. Реальный JSON Schema 2020-12/Ajv на сервере, validated Reference Account/Transfer DTO.
- API Lab имеет явно выбранные Real Local API/Simulation, фиксированные local origins, request builder, headers/query/body/env, response metadata/UTF-8 body sizes/duration, collection/code/rules persistence, history, schema assertion, safe dotted Assertions Builder и Playwright export, structural Contract Diff и seed generator.
- Idempotency/Atomicity/Pagination/Authorization/Jobs эксперименты исполняют реальные HTTP и записывают objective pass/fail только по фактическому результату. Race Lab показывает детерминированное stale-write расписание и защиту version в Simulation.
- Каталог 9 независимо активируемых Bug Hunt задач, скрытые до явного раскрытия solutions, manual report drafts, hints и отдельные regression oracles. Просмотр решения не засчитывает обнаружение дефекта.
- Evidence сохраняется в профиле и передаётся в существующие QA Workspace datasets и Architecture Lab experiments; ссылки ведут к Network Lab для диагностики.
- Профиль V6: независимые API collections (до 50, без автоматического удаления старых при переполнении), code/headers/environment/assertions. V1–V5 мигрируют без потери прочих данных. Credentials не сохраняются; вводимый код не исполняется в браузере.

### Созданные и изменённые файлы

- Content: `src/content/api/{records,index,catalog.test}.ts`, 30 Markdown, `scripts/generate-api-lessons.mjs`, общий content index.
- Backend: `server/{bank,app,resources,openapi,schema-validation,start,test-start}.ts`, server tsconfig, node regression/integration tests и API/browser Playwright specs, `server/{README,CONTRACT}.md`.
- Domain: `api-workbench`, `api-workspace`, `api-race`, `api-bugs`, их тесты; model/storage/store для V6.
- UI: `ApiWorkbench`, `ApiTools`, `ApiExam`, `ApiOverview`; маршруты, ModulePage, переиспользованный параметризованный NetworkExam; LibraryPages pagination для выросшего каталога.
- Проверки/документация: `tests/api-lab.spec.ts`, адаптированные version checks, `playwright.bank.config.ts`, package/lock, README/docs/content, текущий progress.

### Итоговые проверки

- `npm test -- --reporter=dot`: 41 файл, 148/148 прошли.
- `npm run validate:content`: 8 файлов, 20/20 прошли.
- `npm run bank:test`: 18/18 прошли (HTTP, SQLite, rollback/concurrency, 9 bug negative controls, schema/DTO, expiry/RBAC/rate).
- `npm run bank:typecheck`: strict TypeScript всего server root прошёл.
- `npm run bank:test:api`: 2/2 прошли — настоящий APIRequestContext и browser workflow с 5 live experiments, сохранение/reload и schema valid/invalid.
- `npm run test:e2e -- --workers=1`: 45/45 прошли (1.7 минуты), включая старые профили, модули и новый узкий тёмный layout/exam.
- `npm run build`: TypeScript и production Vite build прошли. Остаются сторонние Zod annotation warnings и предупреждение content chunk ~1.72 MB.

### Ограничения и дальнейшее развитие

- Девять дефектов реализованы и проверены; остальные варианты из рекомендованного (не обязательного) списка не выдаются за реализованные.
- Cursor — документированный offset, без гарантии стабильности при concurrent inserts. Contract Diff — структурный, semantic compatibility требует анализа.
- Jobs — управляемый локальный процесс с явным clock, без внешнего worker/broker. Race simulation не выдаётся за уязвимость SQLite Reference.
- User code запускается локально через Node/Playwright; внутри платформы сохраняется текстом. Открытые ответы/отчёты — самооценка, не автоматический запуск.
- Данные и credentials только synthetic; банк не предназначен для публичного deployment. Local API не включается автоматически на hosted frontend.
- Scope текущего этапа закрыт. Следующий модуль Swagger/OpenAPI не наполнялся; его запуск — отдельное задание. Дальнейшее улучшение: consumer-specific diff, расширенные задачники и более мелкие lazy content chunks.
