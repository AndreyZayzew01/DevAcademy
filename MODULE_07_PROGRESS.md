# Этап 8 — Swagger и OpenAPI

## Состояние

Завершён. Аудит и реализация выполнены 2026-12-07. Канонический источник — `server/openapi.ts`, OpenAPI 3.1.1, действующий `/openapi.json` и локальный Swagger UI `/docs`. Результаты финального прогона приведены ниже; дублирующий контракт не создавался.

## Решения

- Использовать существующие Node/SQLite Testing Bank, Ajv 2020-12, HTTP preview/API Lab и профильный адаптер.
- Учебный редактор хранит самостоятельные snapshots, не перезаписывает серверный источник.
- YAML parser ограничивает aliases/размер; remote/file refs не загружаются. Поддержка контрактных конструкций перечисляется явно, unsupported не считается passed.
- Генерация типов настоящим openapi-typescript; types не заменяют runtime validation.

## План

A аудит; B–C теория/модели; D редактор/explorer/refs; E контрактные проверки; F review/diff/bug hunt; G типы/автотесты; H 25 тем/практика/экзамен; I профиль/интеграции/регресс.

## Ближайшая задача

Первая вертикаль: parse → operation/schema → реальный response → runtime validation → сохранение; затем расширение инструментов, учебных материалов и тестов.

## Реализованные этапы A–H

- Канонический OpenAPI 3.1.1 остался `server/openapi.ts`. Дополнены реальные schemas списков/accounts/tasks/users/jobs, задокументирован 500 и уточнён username (active custom users действительно поддерживаются). Бизнес-правила не менялись.
- `src/domain/openapi.ts`: bounded YAML/JSON parser, conversion, локальный JSON Pointer, references/explorer, structural review, кандидаты на тесты, serialization form/simple. Aliases, duplicate/prototype keys, external refs и complexity overflow отклоняются. Этот structural review не объявляется универсальным OAS validator.
- `server/openapi-validation.ts`: operation/status/media/schema selection, required scalar params/request body/response headers, credential presence, JSON Schema/Ajv runtime и явные invalid/not-found/unsupported/passed категории. Violation содержит instance/schema path, expected constraint, actual и spec pointer.
- `server/openapi-tools.ts`: настоящий openapi-typescript; `npm run openapi:types` создаёт generated/testing-bank.d.ts напрямую из canonical source.
- `OpenapiLab`: редактор с JSON/YAML, syntax preview, import/export, undo/redo, пользовательские копии; explorer/filter/schema/ref, live local bank validation, composition/nullable через реальный Ajv, examples, diff/review/bug fixtures, типы, candidate export в QA Workspace и ссылки на API Lab/Swagger UI.
- 25 тем oas01–oas25, 150 практик и 150 вопросов, включая 50 objective вопросов для экзамена; 6 форматов практики. Сохранены все старые IDs.
- Экзамен: шесть частей (50 theory + чтение/исправление/live API/автоматизация/совместимость). Эталоны скрыты до сдачи, свободные кейсы оцениваются вручную; используется существующий exam adapter. Собеседование scoped на m07.
- 15 Contract Bug Hunt fixtures с requirement/operation/schema/reproduction/expected. Synthetic fixtures прямо обозначены отдельно от actual HTTP; сценарий schema-valid/business-invalid не объявляется schema defect. Reuse BUG-MIN-001.
- Профиль V7 добавляет до 5 пользовательских OpenAPI drafts; миграции V1–V6 сохраняют прежние API коллекции и прогресс. Canonical document не меняется из UI.

### Проверки текущего состояния

- `npm run openapi:test`: 20/20 (parser/refs, реальный DTO, ошибки, type generation и все 15 fixtures).
- `npm run bank:test:api`: 4/4, включая live contract auth/accounts/transfers/pages/jobs и browser editor→live validation→composition→types→draft reload. Первые ошибки E2E были exact label selectors у вложенных select/textarea; заменены на доступные role selectors, повторный прогон прошёл.
- `npm test -- --reporter=dot`: 43 файла, 151/151 прошли.
- `npm run bank:test`: 18/18, прежний банк/regression не сломан.
- `npm run bank:typecheck`: прошёл.
- `npm run build`: прошёл, сохраняются предупреждения Zod/chunk sizes.

### Ограничения runtime поддержки

Поддержаны OAS 3.1.x, локальные refs нециклических schemas, scalar path/query/header parameters, JSON request/response, exact/class/default responses, schema constraints/composition через Ajv, required response headers, bearer/API-key-header presence. Validator не доказывает подлинность token или бизнес-корректность данных.

Явный Unsupported: OAS 2.0/3.0/3.2, cookie/array/content params runtime decoding, deepObject, multipart/XML/non-JSON, recursive refs, external refs, pathItem refs, callbacks/webhooks/custom dialect, dynamic refs/discriminator и directional readOnly/writeOnly/3.0 nullable. Parameter serialization отдельная ограниченная wire-format модель, не runtime coverage.

Следующий шаг: полный E2E regression, обновление docs/README и финальная фиксация результатов. До окончания этого шага этап остаётся в работе.

## Итог этапа 8 — этап I завершён

- 25 опубликованных тем, 150 практик и 150 вопросов; objective bank — 50 вопросов, экзамен — 6 частей (50 theory + 5 открытых сценариев), сохранение и рекомендации по повторению. Эталоны до сдачи скрыты.
- Рабочие OpenAPI Editor/Explorer/Reference/Schema/Runtime Contract/Examples/Composition/Required-Nullable/Serialization/Diff/Review/TypeScript и 15 Contract Bug Hunt задач. Копии и fixtures отделены от actual bank и canonical source; неподдерживаемые конструкции возвращают Unsupported.
- QA integration дополнена созданием связанных draft requirement/case/checklist с operationId, pointer, version и snapshot. Кандидатный dataset ограничен моделью QA и остаётся валидным JSON; прежние артефакты не изменяются. Через существующие Workspace и Architecture Lab доступны трассировка, связывание компонентов, bugs и отчёты.
- Profile V7 сохраняет drafts независимо от истории запросов и API collections; миграции V1–V6 проверены. Root SQLite и пользовательские данные не сбрасывались.
- Общий HTTP transport переиспользуется API/OpenAPI Lab, JSON Schema engine — существующий Ajv. Ajv strictRequired lint выключен, поскольку required без properties является допустимой схемой; сама required проверка остаётся активной (проверено oneOf branches).
- Документация: `docs/openapi-lab.md`, README, docs/content и текущий progress; генерация и тесты доступны npm scripts. Remote CI run не заявляется: удалённой CI-конфигурации до этапа не было.

### Фактические финальные проверки

| Команда | Результат |
|---|---|
| `npm test -- --reporter=dot` | 44 файла, 152/152 |
| `npm run validate:content` | 9 файлов, 21/21 |
| `npm run openapi:test` | 20/20 |
| `npm run bank:test` | 18/18 |
| `npm run bank:test:api` | 4/4, реальные HTTP и browser workflows |
| `npm run test:e2e -- --workers=1` | 48/48, 1.8 минуты, включая прежние профили и narrow dark OpenAPI/exam |
| `npm run openapi:types` | generated/testing-bank.d.ts из canonical source |
| `npm run bank:typecheck` | strict TypeScript прошёл |
| `npm run build` | TypeScript/Vite прошли |

Сохраняются сторонние Rollup/Zod annotation warnings и предупреждения о чанках (content ~1.92 MB, study ~0.60 MB). Ошибок сборки нет.

### Изменённые области

- `src/content/openapi` и generator script, общий каталог;
- `src/domain/openapi*`, `local-bank`, model/storage/store и тесты миграций V7;
- `src/study/OpenapiLab`, `OpenapiExam`, routes/ModulePage и параметр скрытия references в общем NetworkExam;
- `server/openapi*`, canonical schemas, schema-validation и app tools endpoints;
- generated types, package/lock, API/browser/unit/content tests и документация.

### Библиотеки и поддержка

OAS 3.1.1; yaml 2.9.1; openapi-typescript 7.13.0; Ajv 8.20.0/ajv-formats; Swagger UI dist 5.36.0; существующий highlight.js с JSON/YAML языками. Полная support matrix, размеры и архитектурные ограничения — docs/openapi-lab.md.

### Следующий шаг

Обязательных незавершённых задач в scope этапа нет. Postman/Newman не наполнялся. Дальнейшие улучшения: более полный structural lint, consumer-aware semantic diff, recursive/directional schemas и дополнительные parameter/media decoders — только с явной поддержкой и новыми тестами.
