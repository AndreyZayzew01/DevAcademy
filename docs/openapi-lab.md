# OpenAPI Lab — этап 8

## Запуск

Node.js 24.22+, `npm ci`, в отдельных терминалах `npm run bank:start` и `npm run dev`. Откройте `/modules/m07/openapi-lab`. Swagger UI работает на `http://127.0.0.1:4010/docs`. Источник его данных — `/openapi.json`, формируемый **только** из `server/openapi.ts`.

Нажмите «Загрузить контракт Testing Bank»: редактор получает учебную копию. Изменения редактора не изменяют backend, SQLite или канонический документ. Без запущенного API продолжают работать редактор/parser/explorer/diff, а кнопки actual validation/typegen показывают ошибку подключения. Автоматического fallback на имитацию нет.

## Инструменты

| Раздел | Фактическая функция |
|---|---|
| OpenAPI Editor | YAML/JSON, bounded import, syntax preview, formatting/conversion, undo/redo, export, drafts |
| Specification Explorer | Method/tag/text фильтры, operationId, raw operation + HTTP preview и связанная schema |
| Reference Explorer | Локальный JSON Pointer, definition и usages; без внешних запросов |
| Contract Validator | Явный HTTP к фиксированному local bank, выбор method/path/status/media/schema, JSON Schema errors и отдельный business reminder |
| Composition | Реальный Ajv для каждой ветви и oneOf/anyOf/allOf/not |
| Required/Nullable | Независимые presence/type union, проверка arbitrary JSON instance |
| Serialization | form/simple array encoding; это ограниченная wire-format модель |
| Example Validator | Связанные media examples и schema examples через Ajv; externalValue не fetch |
| Diff/Review | Структурный diff; guided/independent заметки, формальные ошибки и критерии после сохранённой попытки |
| Contract Bug Hunt | 15 synthetic fixtures; schema-invalid отдельно от business-invalid, actual HTTP не имитируется |
| TypeScript | Настоящий openapi-typescript, code download и CLI generation |
| Test candidates | Направления required/body/status проверок с operationId/source/version; экспорт в QA Workspace |

## Границы runtime validator

Используется OpenAPI **3.1.1**, 3.1.x поддерживается в описанном подмножестве. JSON Schema — 2020-12 через Ajv. Версия стандарта не объявлена «самой новой»: инструменты должны отдельно поддерживать более новые версии.

Поддержаны non-recursive local schema refs, scalar path/query/header параметры, required request body, JSON media, exact status → class range → default, required response headers, JSON Schema type/required/enum/range/pattern/additionalProperties/arrays/objects/composition/formats. Bearer/API-key-header presence проверяется как часть синтаксического контракта; токен по-настоящему проверяет банк.

Неподдержанные конструкции получают `Unsupported Feature`: версии 2.0/3.0/3.2, внешние/file refs, recursive schemas, custom dialect, dynamic refs, discriminator, directional readOnly/writeOnly, 3.0 nullable, pathItem refs, callbacks/webhooks, cookie/array/content params и deepObject runtime decoding, multipart/XML/non-JSON. Неограниченная schema `{}` не выдаётся за содержательную успешную проверку.

Structural review — **учебная проверка**, а не полный валидатор всех нормативных требований OAS. Она проверяет базовую структуру, уникальность operationId, path required и refs. Отсутствующий бизнес-минимум — неоднозначность требований, а не обязательно формальная ошибка.

Результаты разделены: Specification Invalid, Operation Not Found, Unsupported Feature, Request Invalid, Response Invalid, Validation Passed. Положительный результат относится к выбранным поддержанным ограничениям. Schema-valid ответ с неверным балансом остаётся бизнес-дефектом.

## Ограничения ввода и сохранение

Parser: документ ≤250 KB, depth≤40, nodes≤15000, aliases запрещены, duplicate/prototype keys отклоняются. Dereference ограничивает раскрытие refs, циклы не разворачиваются. Ajv schema≤20 KB/instance≤30 KB/depth≤20; remote refs не загружаются. Regex/сложные пользовательские схемы используйте только как небольшие учебные примеры.

Профиль **V7** добавляет 5 именованных OpenAPI drafts; каждый ≤250 KB. Переполнение не вытесняет старые документы. Undo/redo хранит до 20 изменений в памяти редактора; именованные snapshots сохраняются отдельно. Старые V1–V6 мигрируют с сохранением прежнего прогресса/коллекций. Не вводите реальные credentials в пользовательские примеры. Встроенные login tokens остаются в памяти и маскируются в фактическом response display.

Эталоны review раскрываются после самостоятельного сохранения. Exam references скрыты до сдачи. Open review и свободные кейсы имеют manual/self-assessment статус, actual HTTP/runtime results отмечены отдельно; чтение не означает прохождение.

## Учебная программа

25 Markdown-тем oas01–oas25, 150 практических заданий и 150 interview-вопросов. Охвачены tools/spec, UI/Editor, YAML/JSON, версии/структура, operations/params/body/responses/schemas, required/null/composition/refs/security/examples/nesting/errors, review/diff/types/runtime/CI и Testing Bank.

Экзамен состоит из шести частей: 50 objective вопросов и пять открытых сценариев чтения/исправления/live API/автоматизации/совместимости. Actual выполнение API делается в лаборатории/локальном тестовом проекте; текст кода в экзамене не исполняется и не выдаётся за запущенный автотест. Собеседование scoped на m07, ответы скрыты до собственной попытки существующим общим компонентом.

## Типы и автотесты

```sh
npm run openapi:types
npm run openapi:test
npm run bank:typecheck
npm run bank:test
npm run bank:test:api
npm run validate:content
npm test
npm run build
npm run test:e2e -- --workers=1
```

`generated/testing-bank.d.ts` — воспроизводимый output из canonical TypeScript object; вручную его не поддерживать. Используются библиотеки yaml, openapi-typescript, Ajv/ajv-formats, swagger-ui-dist и существующий highlight.js (только JSON/YAML языки). Точные версии закреплены package-lock.

`server/openapi.node.ts` проверяет parser/refs/fixtures/генерацию. `server/api-tests/openapi.spec.ts` делает реальные HTTP-contract checks auth/accounts/transfers/pages/jobs и browser workflow. `playwright.bank.config.ts` запускает in-memory сервер 4010: перед suite освободите этот порт, рабочая SQLite не затрагивается.

В CI достаточно установить Node 24, выполнить npm ci и перечисленные команды в той же изолированной среде. В репозитории не было удалённой CI-инфраструктуры, поэтому отчёт не заявляет внешнего pipeline run.

## Архитектурная интеграция

HTTP транспорт вынесен в общий `fetchLocalBank`, используемый API/OpenAPI Lab; preview переиспользует прежний builder. Runtime schema engine — существующий Ajv слой банка. Кандидаты на тесты передаются в первый выбранный существующий QA проект как versioned dataset; requirements/cases/defects и traceability создаются существующим QA Workspace с сохранением исходной spec версии. API/Network/Architecture Labs доступны через существующие маршруты. Канонический контракт, черновик, intentionally broken copy и synthetic exchange явно различаются.

Источники: [OAS 3.1.1](https://spec.openapis.org/oas/v3.1.1.html), [JSON Schema](https://json-schema.org/draft/2020-12/json-schema-validation), [yaml parser limits](https://github.com/eemeli/yaml/blob/main/docs/03_options.md), [openapi-typescript Node API](https://openapi-ts.dev/node), [Playwright API testing](https://playwright.dev/docs/api-testing).
