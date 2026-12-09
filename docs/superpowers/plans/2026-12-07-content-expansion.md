# DevAcademy 9.1 — план последовательного расширения

> Для исполнителя: выполнять блоки по порядку, проверять каждый результат и обновлять CONTENT_EXPANSION_PROGRESS.md. Изолированные review-задачи допускаются только по явному требованию применимого skill; расширение модулей выполняется последовательно.

**Цель:** реализовать ТЗ 9.1 из attachment 5ccdd9b2-0b30-4b28-81c2-302bfbd2ad3b, сохранив опубликованные ID, ответы, заметки и ранее созданные лаборатории.

**Архитектура:** общий типизированный каталог остаётся источником задач и связей. Объективный аудит отделён от предметного review. Новые учебные metadata и попытки добавляются совместимо; большие лекции загружаются отдельно от каталожных карточек. Любой запуск/самооценка/изучение эталона имеет отдельное происхождение.

**Стек:** существующие React/TypeScript/Vite/Router/Zustand/Zod/Markdown, без сервера исполнения произвольного пользовательского кода.

## Ограничения

- Русский интерфейс и объяснения; технический термин: English name, смысл, пример с условиями.
- Не увеличивать показатели повторяющимися шаблонами или считать объём текста качеством.
- Рекомендации: 5–10 разобранных примеров, 15–25 задач и 10–15 interview-вопросов для полноценной темы; фундаментальные темы требуют большей глубины. Исключения обосновывать содержанием.
- Сохранить старые ID и историю. Существенно новое условие/ответ получает новый ID и связь с предшественником.
- Не исполнять неизвестный JavaScript, не подменять actual run статическим анализом или fixture.
- Не переписывать работающие лаборатории и не сбрасывать профиль/SQLite.

## A. Фактический Content Audit

Файлы: `src/content/audit.ts`, `src/content/audit.test.ts`, `scripts/audit-content.mjs`, `docs/content-audit-baseline.json`, `docs/content-audit-baseline.md`.

- [x] Написать тест с дублирующимся ID, отсутствующим родителем/внутренней ссылкой и длинной лекцией без примеров. Ожидать diagnostics и `manual-review-required`, а не автоматическую оценку качества.
- [x] Выполнить `npx vitest run src/content/audit.test.ts`, получить воспроизводимый failing test до реализации.
- [x] Реализовать `auditContent(catalog)` → `{summary,lessons,issues}`. Для каждой темы считать слова prose отдельно от code, example sections, tasks/questions, modes/levels/kinds, sources, missing parents/links/solutions/criteria, незавершённые markers. Не изменять каталог.
- [x] Скрипт использует Vite SSR load существующего каталога, сохраняет JSON/Markdown с исходными ID. Повторный запуск без `--baseline` обновляет current отчёт, не заменяет baseline.
- [x] Выполнить тест и `npm run audit:content -- --baseline`; прочитать все critical diagnostics и распределения.

## B. Постоянный стандарт и совместимые metadata

Файлы: `LEARNING_CONTENT_STANDARD.md`, `AGENTS.md`, `docs/content.md`, `src/content/types.ts`, `src/content/learning-types.ts`.

- [x] Зафиксировать структуру темы: вводная ситуация/цели/prerequisites, лекция, Advanced, объяснённые схемы, разные worked examples, guided/independent/advanced practice, interview, topic check, конспект/источники.
- [x] Для заданий определить skill, technologies, inputs/preconditions/constraints/output, mode/difficulty, четыре ступени hints, detailed solution/alternatives/mistakes/rubric/references. Legacy tasks не объявлять соответствующими стандарту автоматически.
- [x] Добавить обязательную ссылку на стандарт в AGENTS, без ослабления действующих правил.
- [x] Расширять типы optional metadata; проверить, что старый каталог загружается и IDs не исчезают. Полноту нового формата проверять отдельно.

## C. Образцовые темы

Существующие темы: Boundary Value Analysis (m02), CORS (m05), Kafka (m04), idempotency (m06), JSON Schema (m07), Postman Variables (m08). Точные IDs взять из baseline, не создавать дубликат темы.

- [x] Для каждой темы: прочитать соседние материалы и первоисточник, составить разные учебные случаи, проверить формальные expected и ограничения.
- [x] Добавить раздельные lecture/advanced/examples/tasks/solutions/questions/check/reference материалы; решение не включать в независимое условие.
- [x] Включить минимум пять содержательно разных worked examples; фундаментальную тему довести до нескольких групп практики и технических вопросов, не вариаций чисел.
- [x] Технически выполняемые эталоны проверять настоящим существующим исполнителем; оставшиеся маркировать как примеры/самооценку.
- [x] После каждой темы: audit, предметный review, доступные unit/content проверки, запись фактических изменений в progress.

Фактические checkpoints C: C1 BVA, C2 CORS, C3 Kafka/RabbitMQ, C4 api19, C5 oas12, C6 pm09 реализованы и прошли предметное review и UI проверки. Последние результаты команд и ограничения — CONTENT_EXPANSION_PROGRESS.md.

## D. Расширение восьми модулей

Принят m01:18 тем,180 новых задач/90 вопросов,90 новых разборов; всего294 задачи/185 вопросов. Предметное review,51 content/239 unit/92 E2E и build/audit проверены. Далее m02; m03–m08 ещё не объявлены расширенными по9.1.

Порядок: m01 → m02 → m03 → m04 → m05 → m06 → m07 → m08. Для каждого модуля отдельные authored files по темам; никакой массовой генерации одинаковых лекций/решений из названия темы.

- [ ] Сверить gaps каждой темы с baseline и стандартом; сохранить хорошие части.
- [ ] Добавить самостоятельные, ситуационные и комплексные задачи по спецификации разделов 28–35; новые IDs, явные предпосылки и альтернативы.
- [ ] Расширить интервью базовым/Middle/advanced ответом и followups; не оценивать свободный ответ по ключевым словам.
- [ ] Добавить контрольные работы и конспекты там, где отсутствуют; предметные лаборатории переиспользовать.
- [ ] Проверить модуль и записать before/after counts, темы/файлы, недостающие задачи. Только затем перейти к следующему модулю.

## E. Общие учебные инструменты

Файлы существующих экранов: `src/study/TaskWork.tsx`, `LibraryPages.tsx`, `Interview.tsx`, `LessonPage.tsx`, `Markdown.tsx`; данные — `src/domain` через действующий adapter.

- [x] Многоуровневые hints и attempt provenance: independent/minor-help/major-help/reference-studied/unsolved. Проверить, что открытие reference не даёт independent pass и не переписывает прошлую попытку.
- [x] Practice Center: module/topic/skill/difficulty/format/technology/status/errors/hints/date и режимы new/retry/errors/assisted/weak/random/interview/live/cumulative, все из одного каталога.
- [x] Mistakes Journal: фактическая objective reason либо явно самостоятельная запись, комментарий/категория, связь с повторной попыткой.
- [x] Review Center: existing schedule + last attempts/errors/hints/confidence, прозрачная учебная эвристика, не прогноз забывания.
- [ ] Cumulative/Live Coding: prerequisites, no-hints mode, optional timer, drafts/reset/copy/export/alternatives; только безопасные объективные checks, без исполнения неизвестного кода.
- [x] Для новых profile fields добавить отдельную схему и миграции V1–V8 с roundtrip старых ответов/заметок/workspaces. Исключить устаревшие async whole-workspace saves.
- [ ] UI: только наполненные вкладки, TOC/search/bookmarks/reading position, сопоставление ответа и solution после попытки, next task и attempts.
- [ ] Разделить metadata и тяжёлые Markdown/modules, проверить network/build artifacts: главная не загружает тексты всех лекций.

### Следующий шаг E: данные выбранного урока

Канонический типизированный каталог сохраняется для авторства и аудита. Генератор navigation summary дополнительно создаёт детерминированные JSON bundles по опубликованному lesson ID: metadata урока, его задания и вопросы; Markdown остаётся отдельным. Generated bundles не являются вторым авторским источником и не добавляют материалов в счётчики.

LessonPage загружает один bundle через закрытый Vite manifest, а соседей и модуль берёт из summary. Неизвестный ID не превращается в произвольный путь; смена маршрута игнорирует устаревший ответ загрузки. Хранилище и идентификаторы не меняются. Синхронный каталог остаётся для аудита и пока ещё для глобальной практики/интервью.

Проверки до публикации: сначала падающий network test на full content/index при открытии урока; совпадение всех generated bundles с JSON-представлением канонического каталога; прямые ссылки, смена ID, неизвестный ID, практика/вопросы/контрольная, notes/favorites и прежний профиль. Затем content/unit/build/E2E/audit. Статус: план реализации, не выполненная оптимизация.

## F. Приёмка

- [ ] Свежие `audit:content`, `validate:content`, `npm test`, `npm run build`, `npm run test:e2e`.
- [ ] Проверить реальный Bank/API/Newman при изменении соответствующих сценариев; не заявлять невыполненные команды.
- [ ] Direct/mobile/light/dark, новый профиль и мигрированный профиль с историей, notes/favorites/exams/lab drafts.
- [ ] Сравнить baseline/current по темам и форматам, провести предметный review технических механизмов и решений.
- [ ] Итоговый progress: реализованное/ограничения/незавершённое разделены. Полная цель закрывается только при фактическом расширении всех заявленных областей.
