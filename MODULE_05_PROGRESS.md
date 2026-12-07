# Этап 6 — «Сети, HTTP и клиент-серверное взаимодействие»

## Текущее состояние

- Первый аудит выполнен 2026-12-06.
- Текущий внутренний этап: A — основы сетей.
- Модуль уже зарегистрирован как `m05` (номер 5). Урок `l05` и связанные практика/вопросы об идемпотентности уже опубликованы в `src/content/lessons`; сохраняю их ID и расширяю материал до темы HTTP-методов.
- HTTP/Playwright сейчас представлены единичными демонстрационными уроками, полноценного курса и Network Lab нет.
- V4-профиль уже содержит прогресс, QA Workspace и Architecture Lab. Миграции работают V1–V3 → V4. Новые данные этапа будут добавляться отдельной обратно совместимой версией, только если их нельзя сохранять через имеющиеся учебные записи.
- `m05` зависит от `m04`; следующая целевая программа — REST API/OpenAPI. Идентификаторы существующих уроков не меняются.
- Репозиторий не содержит `.git` в корне; коммиты невозможны без отдельного git-репозитория.

## План этапов по ТЗ

| Этап | Статус | Результат |
|---|---|---|
| A. Основы сетей | Завершён | net01–net06: теория, практика, интервью; модели передачи данных, порты, DNS, TCP |
| B. Основы HTTP | Завершён | URL/lifecycle/HTTP, сохранённый урок методов, статусы, headers/body, локальный Request Builder + URL/JSON/status inspectors |
| C. Защищённое взаимодействие | Завершён | TLS, cookies/session, auth/JWT/OIDC, CORS; четыре синтетические модели |
| D. Дополнительные протоколы | Завершён | Cache/ETag, HTTP/1.1–3, WebSocket, SSE/polling, webhook |
| E. Network Lab | Завершён | 15 локальных вкладок/моделей, HTTP builder, Network Inspector и отдельная библиотека сетевых справочников |
| F. Диагностика и автоматизация | Завершён | walkthrough DevTools, 9 диагностических кейсов, Fetch/Playwright примеры и Network Inspector redaction |
| G. Подготовка к собеседованиям | Завершён | 125 заданий, 125 интервью-вопросов, модульное собеседование и сохраняемый итоговый экзамен (8 объективных + 2 открытых кейса) |
| H. Интеграция и контроль качества | В работе | профиль V5, миграция V1–V4, интеграционные ссылки и регрессионные прогоны; требуется итоговая полная проверка |

## Уже выполнено при аудите

- Изучены `AGENTS.md`, `docs/content.md`, `README.md`, модули и каталог, прогресс этапов 4–5, профиль и существующие практики.
- Проверены критерии ТЗ и наличие HTTP-урока `l05`; полное покрытие тем ещё отсутствует.
- Не запускались сетевые сервисы и внешний трафик. Учебные примеры должны оставаться локальными и синтетическими.

## Этап A — завершён

- Опубликованы `net01`–`net06`: сети и метрики, OSI/TCP/IP, адресация/loopback/NAT/CIDR, порты и socket, DNS и кэш, TCP/UDP/QUIC.
- Теория даёт примеры с явными условиями, QA-диагностику и ссылки на первичные источники; OSI дан как концептуальная, приблизительная модель.
- Добавлено по пять заданий и интервью-вопросов на урок; новые ID не пересекаются с существующими.
- Существующий `l05` и все прежние practice/interview IDs не изменялись; тема переименована уточнённо до «HTTP-методы и идемпотентность».
- `/modules/m05/network-lab` включает четыре детерминированные модели: передача пакетов (параметры bandwidth/RTT/loss и фиксированный seed), маршрутизация по TCP/UDP порту, DNS запись/кэш/TTL/ошибки на виртуальном времени, базовые переходы TCP.
- Ограничения показываются в UI: модель не отправляет сетевой трафик, ограничивает размер полезных данных 10 MB и журнал 200 событий, не имитирует полный TCP congestion control.
- Созданы `src/domain/networking.ts`, `src/domain/networking.test.ts`, `src/content/networking/catalog.test.ts`, `tests/networking-lab.spec.ts` и шесть Markdown-уроков.

### Проверки этапа A

- `npx vitest run src/domain/networking.test.ts src/content/networking/catalog.test.ts` — 2 файла, 5 тестов прошли.
- `npm run validate:content` — 7 файлов, 19 тестов прошли.
- `npm test -- --reporter=dot` — 32 файла, 123 теста прошли.
- `npm run build` — TypeScript и production-сборка прошли; остаются существующие предупреждения Rollup/Zod и общий чанк 1.28 MB.
- `npx playwright test tests/networking-lab.spec.ts --workers=1 --reporter=line` — 1 E2E сценарий прошёл (ModulePage, прямой переход, loss input, port routing, DNS и TCP состояния).
- В первом E2E запуске неоднозначный role selector `SYN` совпал с `SYN-ACK`; тест исправлен на exact match, повторный запуск прошёл. Код симуляции не менялся.

## Этап B — завершён

- Опубликованы `net07` URL/URI/URN, `net08` lifecycle браузерного запроса, `net09` HTTP messages/stateless, `net11` статусы, `net12` headers и `net13` body. Существующий `l05` помещён в последовательность между HTTP basics и statuses и расширен темой методов без смены ID.
- Для каждой темы этапа B — пять сценарных практик и пять интервью-вопросов. Семантика методов включает safety/idempotency, PUT/PATCH, повтор POST, DELETE, HEAD и OPTIONS.
- Network Lab получил HTTP панель с URL Parser, безопасным локальным Request Builder, JSON syntax inspector, HTTP status quick reference и preview, в котором `Authorization`, `Cookie`, `Set-Cookie`, `Proxy-Authorization` маскируются, а повторяющиеся headers остаются отдельными.
- `src/domain/http.ts` проверяет HTTP(S) URL, исключает fragment из request target, сохраняет повторные headers с регистронезависимым поиском имени, проверяет JSON и ограничивает body 1 MB. Никакой fetch/внешний запрос не выполняется; это preview.
- Источники уроков: WHATWG URL, RFC 9110/9111/9112/9113/9114, RFC 5789, RFC 8259, WHATWG Fetch и MDN; контракты API и учебные упрощения отмечены отдельно.
- Обновлён каталог авторов, README отражает текущий статус наполнения.

### Проверки этапа B и текущая база

- `npx vitest run src/domain/http.test.ts src/domain/networking.test.ts src/content/networking/catalog.test.ts src/content/catalog.test.ts src/content/foundations/materials.test.ts` — 5 файлов, 19 тестов прошли.
- `npm run validate:content` — 7 файлов, 19 тестов прошли; все опубликованные уроки имеют родителя, все task/question IDs уникальны.
- `npm test -- --reporter=dot` — 33 файла, 128 тестов прошли.
- `npm run build` — TypeScript и production-сборка прошли. Сохраняются предупреждение о чанке 1.35 MB и Rollup warnings о PURE annotations в Zod.
- `npx playwright test tests/networking-lab.spec.ts --workers=1 --reporter=line` — 1 E2E сценарий прошёл, включая redacted preview и невалидный JSON. Первый прогон после переименования `l05` проверял старую подпись; тест обновлён и прошёл повторно.

## Этап C — завершён

- Опубликованы `net14`–`net17`: HTTPS/TLS и certificate validation; browser Cookies vs server Session; authentication/authorization, JWT/JWS, OAuth 2.0/OIDC; Same-Origin Policy и CORS/preflight.
- Для четырёх тем добавлены 20 практических задач и 20 интервью-вопросов.
- Network Lab дополняет предыдущие инструменты четырьмя синтетическими панелями: TLS handshake diagnosis, Cookie Inspector, Authentication Simulator + JWT Inspector, CORS Simulator.
- `src/domain/network-security.ts` содержит ограниченные чистые модели cookie matching/expiry, role gate (401/403), token expiry по виртуальному времени, CORS allow-origin/method/header/credentials/preflight и JWT Base64URL JSON decode. JWT decode прямо обозначен как не проверяющий подпись; TLS симуляция не читает сертификаты/сеть.
- E2E отдельно проверяет CORS allow/deny, synthetic login, role denial/expiry, cookie cross-site ограничения и TLS hostname mismatch; данные не отправляются наружу.
- Предупреждения об источниках истины разведены: HTTP security policy конкретного браузера/API не обобщается по упрощённому симулятору.

### Проверки после этапа C

- `npm test -- --reporter=dot` — 34 файла, 133 теста прошли.
- `npm run validate:content` — 7 файлов, 19 тестов прошли.
- `npm run build` — TypeScript и production build прошли; остаются предупреждения Zod PURE annotation и чанка 1.39 MB.
- `npm run test:e2e -- --workers=1` — 40/40 сценариев прошли за 1.4 минуты.
- На content validation найден один вопрос с названием, дублирующим прежний модуль; название уточнено без смены нового ID, повторная валидация и полный набор прошли.

## Этап D — завершён

- Добавлены `net18` HTTP Cache (freshness, Cache-Control, ETag/Last-Modified, conditional requests), `net19` HTTP/1.1–3, `net20` WebSocket, `net21` SSE/short/long polling и `net22` webhooks.
- Для каждой темы — пять предметных заданий и пять интервью-вопросов; суммарно опубликованы 22 сетевых раздела/темы, 110 новых заданий и 110 новых вопросов (плюс прежние материалы `l05`).
- `src/domain/network-protocols.ts` содержит ограниченные deterministic модели freshness/ETag/304/no-store, переходов WebSocket, cursor/счётчика SSE/polling и идемпотентной webhook доставки при commit-before-ack-loss.
- Network Lab теперь имеет 12 вкладок/учебных областей: передача; порты; DNS; TCP; URL/HTTP Builder/JSON/status; TLS; Cookie; Auth/JWT; CORS; cache; WebSocket/SSE/polling; webhook. Все локальные, без реальных подключений.
- Созданы `src/domain/network-protocols.test.ts` и новые уроки `net18.md`–`net22.md`; обновлены маршруты, каталог и E2E сценарий.
- Ограничения моделирования явно обозначены: полный RFC cache precedence, фактические browser streams, реальные cryptographic signatures, серверные retry/dead-letter механизмы не исполняются.

### Проверки этапа D

- `npx vitest run src/domain/network-protocols.test.ts src/content/networking/catalog.test.ts` — 2 файла, 5 тестов прошли.
- `npm run validate:content` — 7 файлов, 19 тестов прошли.
- `npm run build` — production build прошёл; остаются предупреждение о чанке 1.43 MB и Rollup warnings в зависимости Zod.
- `npx playwright test tests/networking-lab.spec.ts --workers=1 --reporter=line` — 3/3 прошли. Исправлены условия/селекторы только E2E-проверки.

## Архитектурные ограничения

- Русскоязычные объяснения; новый термин включает английское название, смысл и явные условия примера.
- Один первичный источник у каждого нормативного/инструментального утверждения; не смешивать RFC, браузерную реализацию, контракт API и учебное упрощение.
- Не исполнять пользовательский код (`eval`/`Function` запрещены), не отправлять введённые данные внешним сервисам, виртуальное время вместо sleep.
- Не сохранять секреты; маскировать Authorization/Cookie в экспортах. Размер данных и история событий ограничены.
- Все симуляции детерминированные и честно обозначают пределы модели.

## Проверки

- Перед этапом: последний известный полный прогон этапа 5 — `npm test` 118/118, `npm run validate:content` 18/18, `npm run test:e2e` 38/38, `npm run build` успешен. Это базовое состояние, не проверка изменений этапа 6.

## Следующий конкретный шаг

Этап 6 завершён. При дальнейших изменениях сетевого модуля сохранять ID и пользовательский прогресс, запускать content validation, unit, E2E и build. В рамках этого задания следующие учебные модули не начинались.

## Этапы E–G — завершены

- Network Lab включает 15 локальных областей: передача, порты, DNS, TCP, URL/HTTP, TLS, Cookie, Auth/JWT, CORS, cache, WebSocket/SSE, webhook, diagnostics, Network Inspector и Fetch/Playwright.
- Добавлена отдельная страница справочников по HTTP methods/status/headers, CORS, cookies, JWT, Playwright и DevTools с первичными источниками.
- Browser DevTools walkthrough объясняет проверку Network/Console/Application, timing breakdown, HAR hygiene и риски фильтров. Новые уроки `net23`–`net25` покрывают DevTools, диагностику и автоматизацию.
- Тренажёр содержит 9 сценариев DNS, TCP, TLS, CORS, auth, cache, gateway, frontend и HTTP route. Ошибка результата отделяет симптом от гипотезы root cause и предлагает следующий шаг.
- Network Inspector принимает ограниченный JSON capture до 500 KB/100 записей; до рендера скрывает credential headers, URL userinfo и чувствительные query-параметры. Это HAR-подобный ограниченный формат, не полный парсер HAR.
- Добавлено 15 новых задач и 15 новых вопросов; итого модуль содержит 25 тем (24 новые плюс сохранённая тема `l05`), 125 новых задач и 125 новых interview-вопросов.
- Подключены модульное собеседование и экзамен: 8 объективных вопросов и 2 открытых кейса с рубрикой самооценки. Экзамен использует общий механизм снимка попыток и сохраняется в профиле.

### Проверки этапов E–G

- `npm run validate:content` — 7 файлов, 19 тестов прошли; каталог проверяет 24 новые сетевые темы и суммарно 125 заданий/вопросов.
- `npx vitest run src/domain/network-tools.test.ts src/content/networking/catalog.test.ts` — 2 файла, 4 теста прошли.
- `npx playwright test tests/networking-lab.spec.ts --workers=1 --reporter=line` — 5/5 прошли: сетевые модели, redaction, диагностика, справочник, экзамен, security, cache/realtime/webhook.

## Этап H — завершён

- Подключены переходы из m05 к Architecture Lab и QA Workspace, а также страницы справочника, экзамена и собеседования. Открытие страницы по-прежнему не засчитывается за прохождение темы.
- Профиль обновлён с V4 до V5. `networkingLab.experiments` проверяется Zod, ограничен 100 снимками по 12 KB; миграции V1–V4 заполняют новое поле пустым массивом, сохраняя прежние данные.
- Сохранение учебного HTTP-запроса оставляет только redacted request line/headers и опускает body. Снимок диагностики хранит выбранный кейс, результат и следующий шаг; sanitizer скрывает секретные заголовки, bearer credentials и известные секретные query-параметры.
- Unit-тесты проверяют ограничение истории, валидацию/маскирование, а также миграцию V4→V5 и сохранение прежних избранных/заметок.
- README и `docs/content.md` обновлены по фактическому результату.

### Итоговые проверки

- `npm test -- --reporter=dot` — 37 файлов, 143 теста прошли.
- `npm run validate:content` — 7 файлов, 19 тестов прошли.
- `npm run test:e2e -- --workers=1` — 43/43 прошли, включая Network Inspector redaction, сохранение экзамена и сетевого снимка после reload, CORS/Auth, и регрессию Architecture Lab/QA Workspace.
- `npm run build` — TypeScript и production build прошли.
- Сохраняются предупреждения Vite о чанке около 1.46 MB и Rollup annotations в сторонней Zod; ошибок сборки нет.

## Ограничения готовой версии

- Симуляторы обучающие и локальные: реальные DNS/TCP/TLS/browser network и произвольный Fetch не выполняются.
- Network Inspector принимает упрощённый JSON, а не полный HAR. Маскирование ориентировано на типовые имена секретов; перед внешней отправкой данных всё равно нужна ручная проверка.
- HTTP cache, cookie policy, authentication, TLS, WebSocket и timing представлены ограниченными моделями; точное поведение зависит от браузера, RFC, сервера и API-контракта.
- Экзаменационные открытые кейсы оценивает пользователь по критериям; автоматический балл выставляется только объективным вопросам.
- Сохраняются только HTTP request summary и диагностические записи; сырые тела запросов и произвольные состояния всех симуляторов не сохраняются.
