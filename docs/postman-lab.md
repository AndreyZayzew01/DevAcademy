# Postman и Newman: поддержка и проверка

Модуль m08: 30 тем pm01–pm30, 180 практик, 180 вопросов, предметные разборы и 30 схем. Контент и IDs доступны из общего каталога. Открытая практика оценивается вручную по рубрике; только объективные задания проверяются автоматически.

## Маршруты

| Маршрут | Назначение |
| --- | --- |
| /modules/m08 | Учебные темы и переходы |
| /modules/m08/postman-lab | Collections, Environments, scopes, scripts, assertions, workflow, datasets, Runner, Bug Hunt, reports, QA-связи |
| /modules/m08/project | Банковский проект и 18 групп навыков |
| /modules/m08/reference | Sandbox API и 15 объяснённых сниппетов |
| /modules/m08/exam | 60 вопросов + шесть открытых кейсов: семь частей экзамена |
| /modules/m08/interview | Только вопросы текущего модуля |

## Режимы исполнения

| Источник | Что действительно выполняется | Граница вывода |
| --- | --- | --- |
| simulated-run | Декларативные проверки заданного fixture | Нет HTTP, auth/commit не доказаны, HTTP timing не измеряется |
| browser-declarative-run | Fetch только к 127.0.0.1:4010/4011, декларативные metadata | Не выполняет произвольные pre/post scripts |
| Внешний Newman 6.2.3 | Настоящие HTTP и Postman Runtime scripts в доверенных авторских коллекциях | Только v2.1; не v3, не весь современный App API |
| imported-newman-json / summary | Импорт фактической статистики и очищенных failures | Файл не подтверждает самостоятельность или подлинность |
| imported-postman-cli-summary | Явно нормализованный summary с source=postman-cli-summary | Не заявлена поддержка всех native CLI report formats; CLI здесь не установлен |
| manual-record | Ручная запись пользователя | Не объективный запуск |
| imported-platform-summary | Повторный импорт экспортированной платформой сводки | Сохраняет originalSource, не создаёт новое доказательство HTTP |

Платформа не запускает неизвестные коллекции Newman на сервере. Нет eval/Function для пользовательских scripts. Внешние команды выполняют только доверенные файлы репозитория на synthetic банке; scripts неизвестного файла требуют отдельного review вне приложения.

## Матрица возможностей

| Требование этапа | Реализация и проверка |
| --- | --- |
| Collection/Folders/Requests | JSON + форма, headers/body/query/Bearer, перемещение/порядок/копирование/удаление, сохранённые копии, v2.1 import/export. Новые requests имеют UUID; при копировании ID новый. Официальная Draft 4 schema проверяет экспортированные коллекции и доступна через локальный validator. |
| Environments | Типизированный supported-subset import, unique keys, enable/disable, secret flag, copies/activation/export; sensitive values по умолчанию пустые при сохранении/экспорте. Маска не является шифрованием. |
| Scopes | global→collection→environment→data→local, Inspector source/override/secret/disabled, очистка local/data, очищенные учебные scope drafts, перенос collection variables в JSON. Черновик не продолжает runtime-сессию. |
| Scripts | Сохранение текста, snippets, экспорт events; анализ/поиск ошибки/самооценка, реальный внешний Newman. Произвольный JS браузером не исполняется. |
| Assertions | Status/set, headers, JSON/presence/absence/value/type, number/string/array/every/schema/time; actual/expected/reason, копирование pm.test и metadata. Генерация сохраняет тип и экранирует строки. |
| JSON Schema | Общий переносимый structural subset: type/properties/required/additionalProperties/items/bounds/enum/composition. Непереносимые keywords отклоняются. Browser Runner без validator явно сообщает Unsupported, не pass; отдельный Builder вызывает настоящий local Ajv. |
| Chaining/Workflow | Проверка prerequisites до extraction; set/clear/extract/condition/next/skip; maxVisits 1–10 и общий limit 30; остановка на fail/error, missing/unknown links явны. Экспорт поддержанных scripts, счётчики изолированы по requestId и iteration. |
| Runner | Collection/Folder/Environment/Dataset/iteration/count selection, preview порядка, stop/AbortController, JSON/CSV, фактические response snapshots, раздельные счётчики, source labels. HTTP timeout 8s. Ноль assertions не означает успех. |
| Datasets | До 20 строк/50 KB, именованные drafts, collection link, JSON/CSV import/export, iteration preview. Есть 10 готовых групп, включая roles/tokens/filter/sort/CRUD/idempotency. CSV-типы и missing/null различаются явно. |
| Mock/Console/History | Fixture mode, execution log/variable changes, очищенные persisted Request/Response snapshots. Это не эмуляция Postman Console для неизвестного JS. |
| OpenAPI | Импорт 3.1.x supported subset в request candidates; security:[] → noauth, warnings по сложным конструкциям. Auth/data/business assertions проверяются вручную; canonical backend не меняется. |
| Bug Hunt/Debugger | Пять объективных script/debug задач и девять существующих isolated API faults уровней Junior–Middle+. Те же oracle проходят Reference и падают по ожидаемой причине на Bug Hunt. Ручной разбор сохраняется отдельно от actual report. |
| Банковский проект | Login alice/bob, before/after обеих сторон, create/read/replay/conflict/history и cleanup. Намеренно слабая status-only версия показывает ложное чувство полноты. Последовательный replay не выдаётся за race test. |
| Reports | Native Newman stats/timings/iterations/script errors/failures; missing fields явно неизвестны; сравнение двух runs, source, expected/actual/request, QA export/defect draft. Лимит 30: никакого автоматического вытеснения, только явный confirm-delete и экспорт. |
| QA traceability | Requirement→operationId→case→collection/request ID→assertion; snapshot связи, manual candidate, matrix. Report/failure→QA summary/defect draft с triage. Импорт не создаёт фиктивный passed QA run и не превращает каждый assertion в case. |
| Playwright | Сравнения запроса/status/body/type/params/auth/fixtures/idempotency/final state/polling; реальные существующие server/api-tests указаны отдельно. |
| Progress/exam | Теория, tasks, drafts, datasets, отчёты, hints, attempts, self-check и экзамен сохраняются. Объективное, ручное и симулированное показаны раздельно. References скрыты до сдачи. |
| CLI/CI | Рабочие Newman scripts; документированные CLI examples с версионными ограничениями; GitHub/GitLab CI configs и фактический JUnit. Внешний cloud CI и Postman CLI не заявлены запущенными. |

## Файлы и команды

Инструкции App import, локальных ключей, Windows/Unix, datasets и reports: [postman/README.md](../postman/README.md). Генератор `npm run postman:export` создаёт root artifacts и те же download mirrors в public/postman. Полные банковские коллекции предназначены для внешнего Postman/Newman: их JavaScript не будет незаметно заменён декларативной симуляцией в браузере.

Проверки: validate:content, test, build, test:e2e, bank:typecheck, bank:test, postman:test, postman:smoke/regression/banking/data/support/datasets/bugs. Negative-control harness exit 0 означает обнаружение ожидаемого дефекта; обычная failed suite не подавляется.

Профиль V8 добавляет Postman workspace. V1–V7 мигрируют с сохранением прежнего прогресса; новые optional history/details/datasets/scope drafts читаются из прежнего V8 без сброса. Автоматического удаления старых коллекций, отчётов или данных банка нет.

## Ограничения среды

- Node 24.22.1, Newman 6.2.3. Официальная Collection schema хранится рядом с exports.
- Production audit: 0. В legacy dev-tree Newman остаются 18 advisories (6 moderate,12 high), critical=0 после узкого Handlebars 4.7.10 override. Не применялся force downgrade; запускать только доверенные synthetic коллекции.
- Browser transport: raw bodies/headers и per-request Bearer; сложные auth, inherited scripts, dynamic APIs, multipart, сторонние packages — внешний runtime. Отсутствующие переменные и unsupported функции не считаются пройденными проверками.
- CLI и облачная публикация результатов не выполнялись. Не требуются аккаунты или отправка учебных credentials в облако.

Первоисточники: [Postman Sandbox](https://learning.postman.com/docs/tests-and-scripts/write-scripts/postman-sandbox-reference/overview/), [Collection v2.1 schema](https://schema.getpostman.com/json/collection/v2.1.0/collection.json), [Newman](https://learning.postman.com/docs/collections/using-newman-cli/installing-running-newman), [CLI local runs](https://learning.postman.com/docs/postman-cli/postman-cli-collections), [Newman→CLI/v3](https://learning.postman.com/latest-v-12/docs/reference/newman-cli/migrate-to-postman-cli), [Chai](https://www.chaijs.com/api/bdd/), [JSON Schema](https://json-schema.org/specification), [Playwright API](https://playwright.dev/docs/api-testing).
