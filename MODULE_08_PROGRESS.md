# Этап 9 — Postman и Newman

## Состояние

Завершено и проверено. Итоговый scope, доказательства и ограничения — в последнем разделе этого файла. Прочитано новое ТЗ e97d946a-e4a9-4b05-a577-1163c1a355bf. Проверены AGENTS, предыдущие реализации, scripts и отсутствие Postman артефактов. Существующие пользовательские изменения в git не сбрасывались.

## Повторный аудит по запросу пользователя

Полный этап НЕ реализован: в src/content/index.ts нет Postman контента, в src/main.tsx нет Postman Lab маршрута, в domain model нет Postman workspace/report import. Реализованы только экспорт smoke-коллекции/окружения и реальный Node/Newman runner. 30 уроков, 150 практик/вопросов, лаборатория, report import и экзамен пока отсутствуют. Нельзя считать успешные два HTTP-запроса доказательством готовности модуля.

Повторный `npm run postman:smoke` подтвердил 2 запроса / 5 assertions / 0 failures. `npm audit --omit=dev` показал 0 production vulnerabilities; общий audit dev tree требует отдельного разбора. Вывод о работоспособности относится только к этому smoke-сценарию, а не ко всем требованиям этапа 9 или повторной полной проверке предыдущих модулей.

## Первый рабочий сценарий

- `scripts/export-postman.mjs`: настоящая Collection v2.1 и environment без сохранённого accessToken; login→pm.environment.set→защищённый accounts request→assertions→unset.
- Экспорты находятся в `postman`, совместимы с импортом в Postman/Newman. Обращение только к имеющемуся Testing Bank.
- `scripts/run-postman-smoke.mjs`: настоящий Newman против ephemeral loopback HTTP и in-memory SQLite; рабочая база не затрагивается. Сохранённый отчёт содержит фактическую статистику и failures, без credentials/response bodies.
- Команды: `npm run postman:export`, `npm run postman:smoke`.
- Совместимость сверена с официальными Postman Docs: Newman использует v2.1, Postman CLI также имеет отдельный v3/migrate workflow. Не заявляем поддержку v3 в Newman.

## Ограничения и следующий шаг

## Продолжение: модели и первый интерфейс

- Формальная цель полного этапа 9 активна. Первый smoke не является критерием завершения scope.
- `src/domain/postman.ts`: безопасный импорт summary/native Newman JSON с проверкой счётчиков, ограничением размера и разделением imported/simulated источников; scope resolution global→collection→environment→data→local; безопасная генерация pm.test из декларативных assertions.
- Profile V8 добавляет независимые collections/environments/reports/script drafts с лимитами; V1–V7 мигрируют, старые API/OpenAPI/learning данные сохраняются. Новые tests проверяют roundtrip V7→V8.
- `/modules/m08/postman-lab`: report import и восстановление после reload; Collection Builder с folders/requests/name/method/url/query/headers/body/bearer/script text/order/duplicate/delete/root move; environment import/export/activation и очистка secrets при сохранении; scope simulator; declarative assertion/pm.test exporter.
- Официальная Collection v2.1 Draft 4 schema сохранена в `postman/collection-v2.1.schema.json`, сервер проверяет её реальным ajv-draft-04. Неизвестные пользовательские scripts не выполняются.
- Подтверждено: smoke Newman 6.2.3 — 2 HTTP/5 assertions/0 failed; official schema test 1/1; domain/migration tests 4/4; TypeScript/Vite build и server typecheck прошли. Report import E2E прошёл. Builder E2E сначала упал из-за exact label selector для вложенного select; переключён на role/name и повторяется.
- Critical Handlebars advisory устранён узким override Newman→handlebars 4.7.10 (patch), smoke после обновления прошёл. Остались 18 dev-tree advisories (6 moderate,12 high), без critical; broad force/downgrade не выполнялся. Требуется итоговый разбор mitigations.

Следующий этап: настоящий banking collection (балансы/transfer/replay/history), datasets и positive/negative Newman runs; затем Runner/Workflow/Data/Import UI, 30 авторских тем, 150+ практик/вопросов, экзамен, CLI/CI/интеграции и полный аудит scope. Они пока не выполнены.

## Продолжение: коллекции, данные и Runner

- Banking Collection v2.1: Setup isolated session, login alice/bob, исходные балансы, Create/Get/Replay/changed-payload conflict, конечные балансы, history и release session. Reference: 13 HTTP / 21 assertions / 0 failed. Та же suite в Bug Hunt обнаружила 7 failures, включая Same transfer ID и обе денежные дельты. Negative harness проверяет ожидаемое обнаружение; обычное падение не подавляется.
- Data-driven Collection и реальные JSON/CSV datasets: 8 классов границ/типов/null/missing/same-account. Каждая строка получает собственную in-memory сессию и fixture. Фактически выполнены JSON и CSV Newman runs: каждый 48 HTTP / 48 assertions / 0 failed.
- Export Center отдаёт generated static mirrors тех же root postman артефактов, не независимые копии. OpenAPI import создаёт v2.1 request candidates с предупреждением о неполноте auth/data/business assertions.
- Browser Runner: real local HTTP либо synthetic fixtures; только typed x-devacademy extraction/assertions/next/skip, scripts не исполняются. До 20 iterations/30 steps, unknown/missing variables и loop limits явны. CSV parser обрабатывает quoted JSON fields и отклоняет unsafe/duplicate headers.
- Postman Practice: Sandbox API snippets, Newman/CLI команды с источниками, 5 объективных debugger задач и hint tracking. CLI не установлен/не запускался; его документационные примеры не маркируются actual run.
- 30 авторских records и Markdown уроков pm01–pm30 опубликованы через typed каталог, 180 задач в 6 форматах и 180 interview-вопросов. Content validation прошла (21/21 на текущем наборе).
- Assertions: все базовые API checks переиспользованы; добавлены every-item equality и schema validator с отдельной меткой actual-local-validator. Улучшено deep JSON equality без зависимости от порядка object keys, чтобы совпадать с generated Chai deep equality.

Scope ещё не закрыт: экзамен/обзор навыков, CI configs/JUnit, дополнительные auth/pagination/jobs коллекции и полная интеграционная регрессия/аудит требований остаются ближайшими задачами. Goal остаётся active.

### Фактический результат первого прогона

`npm run postman:smoke` завершён с exit 0: Newman 6.2.3, 2 requests, 5 assertions, failed=0. Отчёт `postman/reports/smoke-summary.json` получен реальным запуском (не fixture). Runtime сообщил legacy fs.F_OK deprecation. Выполнение использовало отдельный случайный loopback порт и in-memory SQLite.

`npm run build` прошёл: TypeScript и Vite exit 0; сохраняются прежние warnings Zod и больших чанков.

Остальной scope этапа 9 не завершён: 30 тем/150 практик/150 вопросов, Postman Lab, модели коллекций/окружений/переменных, script/runner/workflow/data tools, import reports, дополнительные коллекции/datasets, CLI/CI примеры, экзамен и интеграции. Ближайший шаг — валидация и импорт фактического Newman отчёта в платформу, затем расширение учебной лаборатории и контента.

Newman добавлен как devDependency. npm сообщает о 19 уязвимостях его legacy dependency tree; их нужно изучить и зафиксировать до окончания этапа. Не применять слепой npm audit fix, чтобы не менять версии существующих рабочих компонентов.

## Продолжение: расширенная проверка и интеграции

- Дополнительные настоящие Newman suite: Authentication 13 requests / 14 assertions, Jobs 11/15, Pagination 9/13, CRUD 9/11, Contracts 5/8; все failed=0. Contracts сначала обнаружил syntax error сгенерированного script; исправлен template и повторно выполнен весь support runner. Синтаксис всех exported scripts теперь проверяет отдельный Node test без исполнения.
- Все 9 Collection v2.1 проверены официальной Draft 4 schema (postman:test: 3/3). Экспортируются те же assets в public/postman. Smoke создаёт настоящий JUnit XML. GitHub/GitLab CI представлены reviewable примерами, внешний CI не запускался.
- Runner теперь учитывает collection variables и every-equals. Schema без validator явно Unsupported/failed, не silent pass. Автотест проверяет оба результата. OpenAPI security:[] сохраняется как noauth; защищённые операции помечены candidate auth для ручной проверки.
- QA integration: очищенные summaries сохраняются как отчёты, errors создают черновик defect с triage и log attachment; импорт не создаёт фиктивный passed QA run. Проверка схемы/ссылок/неизменности исходных данных добавлена.
- Экзамен и scoped interview доступны прямыми ссылками и из модуля. Экзамен пока требует уточнения соответствия всем семи частям ТЗ.
- Подтверждены npm test: 51 files / 165 tests passed; build exit 0 (прежние warnings Zod/chunk size), bank:typecheck exit 0; focused Postman tests 13 passed. Добавлен mobile Runner E2E с fixture source/reload/без horizontal overflow; общий запуск E2E ещё впереди.

Текущий статус: в работе. Старые пункты «отсутствуют 30 тем/каталог/Runner» выше являются историческим аудитом до реализации, не актуальным состоянием. Следующий шаг: полный scope audit разделов 7–34, traceability case/request/assertion, сравнительные Playwright примеры, дополнительные сценарии/поддержка API и полный E2E. Не объявлять этап завершённым по одним успешным Newman runs.

### Трассировка и экзамен

Добавлен PostmanTraceability: существующий QA project/requirement → сохранённая collection/request → operationId/assertion → явно созданный case. automationRef содержит стабильный collection ID и request path, в description сохраняется snapshot связи; старые cases/requirements не изменяются. Матрица не маркирует запросы как доказанное бизнес-покрытие. Открытые экзаменационные кейсы теперь явно соответствуют частям 2–7 (requests, JS, chaining, datasets, Bug Hunt, CLI/CI), теория составляет часть 1. Новые IDs для существенно изменённых экзаменационных задач сохраняют старые попытки без переоценки.

Focused E2E Postman: 3/3 passed (mobile fixture Runner/source/reload, report import/reload/invalid counters, builder/scopes/script text). Content: 10 files / 22 checks passed. Общая E2E регрессия ещё не запускалась после последних изменений. Следующий шаг: сравнительные Playwright примеры, browser real HTTP/traceability E2E, аудит unsupported возможностей и полноты контента, затем full E2E и финальный status scope.

Добавлена панель Postman→Playwright: запрос/status, body/type, параметризация, auth, fixtures/setup/cleanup, replay-idempotency, конечные балансы/history, bounded polling. Сравниваются scopes/config/runners/reports, явно обозначены prerequisites и неисполнение snippets; используются существующие server/api-tests как работающие примеры. Панель не дублирует будущий модуль Playwright.

### Аудит зависимостей Runner и история

Обнаружен и воспроизведён failing test: после prerequisite assertion fail выполнялся следующий request. Исправлено: fail/error останавливает цепочку, extraction выполняется после assertions и не допускается после HTTP failure; stale данные не подставляются в зависимую mutation. Новый тест стал зелёным. Добавлен AbortController и остановка текущего fetch с сохранением явного результата.

Добавлена ограниченная Request/Response history для browser/fixture runs в report (optional backward-compatible поле V8). Она сохраняет source и numeric evidence, маскирует credential keys и известные secret values, не копирует URL query и non-JSON raw bodies; UI показывает очищенные snapshots в details. Новый тест проверяет masking и сохранение business balance. Проверка header assertions выявила ошибочную валидацию Content-Type как JSON path; отдельный failing test воспроизвёл проблему, исправлено разделением HTTP field name и dotted JSON path.

Общая E2E регрессия до последних изменений: 51/51 passed. После изменений Runner/history требуется focused rerun, затем итоговая регрессия. Текущий полный scope ещё не закрыт: Conditions/Retry/Polling workflow, отдельные datasets/регрессионный экспорт и аудит качества уроков остаются в работе.

### Единая регрессия и Workflow

Настоящий npm run postman:regression: 60 HTTP / 82 assertions / 0 failed, отдельный in-memory банк. Экспорт testing-bank-regression.postman_collection.json объединяет существующие suite папками с независимым setup/teardown. Все 10 коллекций проходят official v2.1 schema и статическую компиляцию scripts (без исполнения).

Workflow schema поддерживает set/clear/extract/assertions/condition/next/skip/maxVisits (1–10) плюс общий step limit; добавлен редактор JSON узлов/связей и экспорт поддержанных scripts с явным предупреждением о замене выбранных events. Тесты проверяют branching/bounded polling и quoting. Postman README расширен: настоящее выполнение, App import, ключи, datasets, CI, source labels и различие negative-control exit.

Экспорт Workflow дополнительно проверен настоящим Newman против ephemeral in-memory банка: положительная condition→STOP выполняет один HTTP; failing prerequisite assertion также останавливает цепь до зависимого запроса. Проверяется несколько extraction в одном event, синтаксис итоговых events и quoting. postman:test теперь 4/4; bank:typecheck passed. Assertions Builder сохраняет выбранное правило также в typed metadata, чтобы Browser Runner не оставался без проверок при добавлении экспортируемого pm.test. Произвольный script по-прежнему не исполняется браузером.

Мобильная регрессия новой сравнительной панели воспроизведена и исправлена: grid article min-width:0, таблицы в существующем scroll wrapper. Повторный узкий E2E прошёл; проверка теперь показывает конкретные выходящие элементы при следующей регрессии.

### Именованные datasets

Data-driven Lab теперь сохраняет до 10 именованных наборов с привязкой к collection; JSON editor позволяет задавать input/expected, добавлять строки, просматривать отдельную iteration, импортировать JSON/CSV и экспортировать оба формата. Runner загружает сохранённый dataset вместе с collection link. CSV экспорт требует одинаковые столбцы, значения экранируются, типовая неоднозначность CSV показана пользователю. Поле datasets optional: старые V8 JSON читаются без сброса; добавлен roundtrip test новых drafts. Эти наборы не маркируются выполненными при просмотре/импорте.

Остаётся полный audit scope, особенно готовые наборы для roles/token/pagination/sorting, Folder selection, эквивалентность schema dialect и предметная глубина 30 уроков. Goal active; этап не отмечен завершённым.

### Учебная глубина, схемы и наборы сценариев

- Добавлены 30 предметных разборов details.ts и 30 технических схем flows.ts; генератор воспроизводит Markdown со стабильными pm01–pm30. Разобраны причины выбора подхода, явные банковские условия, диагностика и ограничения. Content validation 22/22.
- 10 готовых dataset-групп: границы/invalid amounts/required fields/roles/invalid tokens/pagination/filtering/sorting/CRUD/idempotency. Шесть дополнительных коллекций генерируются из соответствующих условий с независимыми sessions; реальный Newman: roles 15/15, invalid tokens 10/10, pagination 25/27, filtering 10/12, sorting 15/17, CRUD validation 20/20; 0 failed. Transfer JSON/CSV и banking replay проверялись отдельными suite. Общий Export Center содержит datasets и коллекции.
- Runner поддерживает Folder selection и preview порядка, без скрытого запуска исключённого Setup; тест подтверждает только выбранную папку. Expected может использовать iteration variable: {{expectedStatus}} преобразуется согласно JSON-типу; failing test сначала воспроизвёл сравнение с literal placeholder, затем исправлен. Exported pm.test с таким expected проверен настоящим Newman.
- Schema exporter ограничен общим подмножеством keywords для локального validator и Newman. Непереносимые dialect keywords явно Unsupported, тест проверяет отказ unevaluatedProperties, а не ложный pass.
- E2E named dataset + QA case сохранение/reload прошёл; исходные Guided cases/runs сохранены побайтно по данным. Focused Postman: 4/4 E2E, 22 domain/content tests по фильтру postman; server postman 4/4, bank:typecheck passed.

Следующий шаг: завершить контроль missing функций и пользовательских сценариев (scope persistence/inspector, history/report counters, сохранение/экспорт datasets, экзамен), затем финальные full checks. Не считать промежуточные тесты закрытием всего этапа.

### Сохранение scopes и прозрачные счётчики

Добавлены optional scopeDraft в V8 (старые профили читаются) и явное сохранение очищенных учебных scopes. Runtime-сессия не объявляется продолженной; Local/Data имеют отдельное завершение. Inspector показывает scope/value/selected-or-overridden/secret/disabled текстом, токены распознаются по имени. Collection Variables можно явно записать в JSON для внешнего runtime. pm.test доступен для копирования.

Runner дополнительно показывает requestsExecuted (фактические response snapshots), requestErrors, executed/passed/failed assertions, skipped requests, unsupported script definitions и завершение iteration. Ноль assertions не считается доказательством прохождения. Следующий шаг — проверка сохранения scopes/экзамена в UI и итоговый полный scope audit. Существующие данные не сбрасывались.

### Настоящий браузерный HTTP и найденный CORS-дефект

Добавлен E2E с настоящим банком на loopback:4010 и отдельной in-memory SQLite, без route mock и без рабочей базы. Первый прогон выявил отсутствие CORS headers на /health (ранний return) и отсутствие точного localhost preview origin:4173 в allowlist. Исправлено: health проходит общую origin policy, добавлены только 127.0.0.1/localhost:4173 рядом с существующим :5173, wildcard не используется. Повторный actual HTTP E2E прошёл: 1 request / 2 assertions / 0 failed, browser-declarative-run и очищенный Request/Response сохраняются через reload. Это независимое доказательство от fixture и Newman.

Экзамен E2E подтверждает 7 частей/скрытые references/сохранение ответов; scope drafts восстановились после reload. Перед CORS изменением focused Postman E2E 5/5 прошли; backend регрессия после CORS запущена отдельно.

### Банковский Bug Hunt, справочник и отчётность

- Добавлен отдельный Sandbox API reference route и 15 объяснённых snippets; 14 API-разделов содержат purpose/syntax/params-return/example/mistakes/compatibility/lesson links. JavaScript syntax проверяет Node test без исполнения. Официальные Postman Docs повторно проверены: v12/v3 отдельно, Newman v2.1, runRequest unsupported Newman.
- Report importer расширен native Newman timings/iterations/script errors и expected/actual/request failure fields. Missing metadata отображается «Не предоставлено», не выдумывается. Поддержаны явно нормализованные CLI summaries и manual-record с отдельными source, не неизвестный native CLI формат. Есть сравнение двух прогонов с предупреждением о несопоставимых условиях. Старые summaries/profiles читаются.
- Добавлен проект/18 навыков: объективно correct, self-checked и theory раздельно; counts материалов/артефактов и source reports реальные. Намеренно слабая status-only collection фактически прошла defective API (12/12), полная suite обнаружила 7 failures.
- Девять Postman fault suites и парные Reference/Bug Hunt runs. Первый atomicity прогон выявил пропущенный обязательный key в учебном запросе (422 до инъекции); добавлен key, все 9 Reference oracle прошли, каждый Bug Hunt выявил свой ожидаемый named oracle. Это 18 настоящих Newman runs; sequential concurrency не заявляется.
- Уточнён payload: backend принимает только fromAccountId/toAccountId/amount, currency request запрещён. Исправлены lesson detail и Playwright parameterized example; пример теперь соответствует canonical контракту.
- Экзамен получил предметные references/альтернативы всех шести открытых частей и пять критериев рубрики; references доступны после сдачи (до неё скрыты), прежние attempts сохраняются.

Следующий шаг: Environment validation, полный scope checklist и свежая общая регрессия после отчётности/справочника/Bug Hunt. Goal active.

### Свежая регрессия и экспорт через браузер

Общие npm test: 54 files / 176 tests passed; validate:content 22/22. Full E2E первый повтор: 52 passed/2 failed (неоднозначный note selector после добавления Bug Hunt и overflow двух длинных report compare selects). Причины воспроизведены; test locator уточнён по содержимому, selects ограничены шириной контейнера. Focused повтор: 6/6 passed, включая настоящий HTTP/сохранение evidence, экзамен, datasets+QA, mobile/reload, импорт отчёта и scopes.

Добавлен E2E настоящих скачиваний: environment import→save→reload→export очищает apiKey; Collection Builder assertion экспортируется как pm.test и metadata, скачанный JSON повторно импортируется с сохранением правил. Этот тест прошёл.

Добавлены stable request UUID для новых запросов и свежие UUID для копий; при сохранении новой копии коллекции missing/duplicate IDs нормализуются без изменения исходной записи. QA automationRef использует request ID, legacy path явно помечен snapshot-path. Тест проверяет сохранность ID после reorder, исправление duplicates и неизменность исходного объекта. Старые опубликованные lesson/task IDs и пользовательские записи не менялись.

### Независимое code review и исправления

Read-only reviewer по requesting-code-review выявил четыре существенных замечания. Все проверены воспроизведением и исправлены:

1. Slow Runner терял новые изменения workspace. E2E сначала упал на исчезновении Newer draft, после merge в актуальное store state прошёл; новая коллекция и параллельно импортированный отчёт сохраняются через reload. File report import и загрузка smoke также читают актуальное состояние перед commit.
2. Nested credential в failed object assertion обходил history redaction. Unit test сначала показал accessToken в report.failures; теперь actual/expected проходят recursive sanitizer, QA summary очищается повторно, импортные сообщения используют общий sanitizer. Тест зелёный.
3. Лимит 30 reports блокировал работу. Добавлены export cleaned summary и только явное confirm-delete выбранного отчёта. E2E проверяет cancel=30, confirm=29, reimport=30, сохранность favorites и 29 остальных отчётов. При повторном выборе того же файла input сбрасывается, чтобы сработал change. Импорт экспортированной платформенной сводки имеет отдельный source с originalSource, не притворяется новым HTTP.
4. Внешний workflow visit counter переносился между iterations. Ключ включает requestId и iteration; реальный Newman прошёл 6 строк с default maxVisits=5. Browser map по-прежнему независим на iteration.

Повторное read-only review подтвердило все четыре исправления; дополнительных важных проблем в них не обнаружено (targeted reviewer checks: 5 files/16 tests passed). Исходные пользовательские материалы и профиль не сбрасывались. Следующий шаг — окончательная матрица scope и full regression после исправлений.

## Итоговый аудит этапа 9 — 2026-12-07

Этап реализован в пределах явно описанных режимов исполнения. Матрица всех функциональных областей и ограничений — docs/postman-lab.md; команды и артефакты — postman/README.md. Исторические незавершённые пункты выше относятся к предыдущим состояниям и закрыты последующими этапами; они оставлены как журнал доказательств.

Итоговый scope: 30 тем/предметных разборов/схем, 180 задач и 180 вопросов; Postman Lab (Collection/Environment/Scope/Script/Assertions/Chaining/Workflow/Runner/Data/Mock/History/Console/Import/Export/Bug Hunt/Reports), 26 проверенных Collection v2.1, JSON/CSV и десять готовых dataset-групп, пустые environment templates, девять настоящих парных fault oracle, банковский проект и неполный status-only контрпример, Sandbox API reference/15 snippets, CLI/CI примеры/JUnit, Playwright сравнения, QA traceability/report/defect drafts, 18 групп навыков, семичастный экзамен и интервью. Форматы и IDs сохранены; профиль V8 мигрирует прежние данные.

Свежие итоговые проверки:

| Команда/область | Фактический результат |
| --- | --- |
| npm test | 55 файлов, 178 тестов passed |
| npm run validate:content | 10 файлов, 22 проверки passed |
| npm run build | TypeScript + Vite exit 0; прежние Zod/chunk-size warnings |
| npm run test:e2e | 58/58 passed при отдельном запуске |
| npm run bank:typecheck | exit 0 |
| npm run bank:test | 18/18 passed |
| npm run postman:test | 6/6 passed: official schema всех 26 exports, syntax, настоящий workflow/6 iterations, отрицательный контроль не подавляет посторонние ошибки |
| npm run bank:test:api | 4/4 passed, реальный browser/API/OpenAPI workflow и concurrency |
| Newman Reference regression | 60 HTTP / 82 assertions / 0 failed |
| Newman data JSON / CSV | каждый 48 HTTP / 48 assertions / 0 failed |
| Newman дополнительные datasets | 95 HTTP / 101 assertions / 0 failed |
| Newman postman:bugs (повтор после усиления guard) | 9 Reference без failures, 9 Bug Hunt обнаружили ожидаемые oracle; exit 0 означает успешный negative-control эксперимент |
| Newman банковская suite (повтор) | Reference 13/21/0; Bug Hunt 13/21/7 ожидаемых failures; слабая suite 12/12/0 на defective банке |
| npm audit --omit=dev | 0 vulnerabilities |
| npm audit dev tree | 18 (6 moderate,12 high), critical 0; scoped Handlebars override, без force downgrade |

Во время одновременных build/unit/E2E первый финальный E2E имел один timeout старого Architecture Lab на экране lazy loading (57/58). Проверка не скрыта: после снятия конкурирующей нагрузки отдельный полный прогон дал 58/58 без изменения старого компонента или ослабления assertion timeout. Ранее найденные реальные регрессии и четыре замечания review исправлены с воспроизведением и повторными проверками.

Ограничения осознанные и показаны пользователю: неизвестный JavaScript не выполняется; Browser Runner — supported metadata subset и фиксированные loopback origins; schema export — переносимое подмножество, неподдержанное явно отклоняется; native Postman CLI здесь не установлен, cloud CI не запускался, CLI import только нормализованного summary. Ни экспорт, ни imported file, ни ручная самооценка не выдаются за объективный внешний запуск. Production secrets в шаблонах отсутствуют; Newman запускается только на доверенных synthetic файлах.

README и docs/content обновлены. Пользовательские изменения не сбрасывались; рабочая база не очищалась; тесты использовали отдельные профили и in-memory API. Ничего не опубликовано и не отправлено в сторонние workspace/CI. Следующий шаг при новом запросе — следующий модуль программы; обязательных незавершённых работ этапа 9 не осталось.
