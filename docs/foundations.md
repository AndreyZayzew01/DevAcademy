# Первый полный модуль DevAcademy

**«Основы тестирования программного обеспечения»** доступен по маршруту `/modules/m01`. В программе 18 уроков, 102 тематических задания и 95 вопросов технических собеседований. Шесть тренажёров добавляют ещё 12 сценариев, поэтому счётчик практики на странице модуля показывает 114.

## Состав курса

Таблица указывает число тематических заданий, включая сохранённые материалы прежнего урока. Сценарии тренажёров и итогового экзамена считаются отдельно.

| № | Тема и исходный Markdown | Практика | Интервью |
| --- | --- | ---: | ---: |
| 01 | [Введение в тестирование](../src/content/foundations/principles/f01.md) | 5 | 5 |
| 02 | [QA, QC и Testing](../src/content/foundations/principles/f02.md) | 5 | 5 |
| 03 | [Error, Defect, Bug, Failure](../src/content/foundations/principles/f03.md) | 5 | 5 |
| 04 | [Верификация и валидация](../src/content/foundations/principles/f04.md) | 5 | 5 |
| 05 | [Семь принципов тестирования](../src/content/foundations/principles/f05.md) | 7 | 7 |
| 06 | [SDLC и процессы разработки](../src/content/foundations/principles/f06.md) | 5 | 5 |
| 07 | [Жизненный цикл тестирования](../src/content/foundations/process-and-design/stlc.md) | 5 | 5 |
| 08 | [Работа с требованиями](../src/content/foundations/process-and-design/requirements.md) | 7 | 5 |
| 09 | [Уровни тестирования](../src/content/foundations/process-and-design/levels.md) | 8 | 8 |
| 10 | [Функциональное и нефункциональное тестирование](../src/content/foundations/process-and-design/quality.md) | 5 | 5 |
| 11 | [Smoke, Sanity, Regression и Retesting](../src/content/foundations/process-and-design/changes.md) | 5 | 5 |
| 12 | [Black Box, White Box и Grey Box](../src/content/foundations/process-and-design/boxes.md) | 5 | 5 |
| 13 | [Исследовательское тестирование](../src/content/foundations/risks-and-delivery/13-exploration.md) | 5 | 5 |
| 14 | [Жизненный цикл дефекта](../src/content/foundations/risks-and-delivery/14-defect-life.md) | 5 | 5 |
| 15 | [Severity и Priority](../src/content/foundations/risks-and-delivery/15-triage.md) | 10 | 5 |
| 16 | [Риск-ориентированное тестирование](../src/content/foundations/risks-and-delivery/16-risk.md) | 5 | 5 |
| 17 | [Ручное и автоматизированное тестирование](../src/content/foundations/risks-and-delivery/17-automation.md) | 5 | 5 |
| 18 | [Критерии завершения и метрики](../src/content/foundations/risks-and-delivery/18-release.md) | 5 | 5 |
| | **Всего** | **102** | **95** |

Во всей программе четыре опубликованных модуля. После расширения первого каталог содержит 21 урок, 123 задания и 104 вопроса для собеседований. Сохранены три демонстрационных урока в других модулях и прежний ID `l01` у расширенного урока об уровнях тестирования.

## Практикумы, экзамен и повторение

- **Классификация проверки.** Пять отдельных полей помогают выбрать уровень, характеристику, цель, основу проектирования и возможность автоматизации.
- **Severity и Priority.** Учащийся выбирает обе оценки и обосновывает их через последствия и бизнес-контекст.
- **Жизненный цикл дефекта.** Выбор следующего действия зависит от версии сборки, события и правил команды.
- **Анализ требований.** В неполной спецификации нужно выделить противоречия, сформулировать вопросы и предложить примеры критериев приёмки.
- **Приоритизация проверок.** План учитывает длительность проверок, зависимости, риск ущерба и условие остановки.
- **Стратегия автоматизации.** Решение описывает уровни проверок, задачи ручного исследования и стоимость сопровождения.

Каждая попытка экзамена включает 20 вопросов из банка на 40 с охватом всех 18 тем, пять письменных кейсов и три вопроса Middle / Middle+ по разным темам. После сдачи доступны ключи, объяснения, тематические результаты и ссылки для повторения. Открытые ответы оцениваются по пяти критериям на 10 баллов. Предыдущие попытки сохраняют собственные задания, эталоны и оценки.

В [справочнике](../src/content/foundations/reference.md) доступны термины, шпаргалки, сравнения, 11 разобранных заблуждений и маршруты дальнейшего изучения.

## Файлы реализации

Markdown каждого урока указан в таблице выше. Метаданные, задания и вопросы распределены по тематическим каталогам.

- **principles** — [f01.ts](../src/content/foundations/principles/f01.ts), [f02.ts](../src/content/foundations/principles/f02.ts), [f03.ts](../src/content/foundations/principles/f03.ts), [f04.ts](../src/content/foundations/principles/f04.ts), [f05.ts](../src/content/foundations/principles/f05.ts), [f06.ts](../src/content/foundations/principles/f06.ts), [index.ts](../src/content/foundations/principles/index.ts).
- **process-and-design** — [authors.ts](../src/content/foundations/process-and-design/authors.ts), [index.ts](../src/content/foundations/process-and-design/index.ts), [questions-changes.ts](../src/content/foundations/process-and-design/questions-changes.ts), [questions-levels.ts](../src/content/foundations/process-and-design/questions-levels.ts), [questions-process.ts](../src/content/foundations/process-and-design/questions-process.ts), [questions.ts](../src/content/foundations/process-and-design/questions.ts), [tasks-changes.ts](../src/content/foundations/process-and-design/tasks-changes.ts), [tasks-levels.ts](../src/content/foundations/process-and-design/tasks-levels.ts), [tasks-process.ts](../src/content/foundations/process-and-design/tasks-process.ts), [tasks.ts](../src/content/foundations/process-and-design/tasks.ts).
- **risks-and-delivery** — [index.ts](../src/content/foundations/risks-and-delivery/index.ts), [questions13.ts](../src/content/foundations/risks-and-delivery/questions13.ts), [questions14.ts](../src/content/foundations/risks-and-delivery/questions14.ts), [questions15.ts](../src/content/foundations/risks-and-delivery/questions15.ts), [questions16.ts](../src/content/foundations/risks-and-delivery/questions16.ts), [questions17.ts](../src/content/foundations/risks-and-delivery/questions17.ts), [questions18.ts](../src/content/foundations/risks-and-delivery/questions18.ts), [tasks13.ts](../src/content/foundations/risks-and-delivery/tasks13.ts), [tasks14.ts](../src/content/foundations/risks-and-delivery/tasks14.ts), [tasks15.ts](../src/content/foundations/risks-and-delivery/tasks15.ts), [tasks16.ts](../src/content/foundations/risks-and-delivery/tasks16.ts), [tasks17.ts](../src/content/foundations/risks-and-delivery/tasks17.ts), [tasks18.ts](../src/content/foundations/risks-and-delivery/tasks18.ts).
- **Экзамен, тренажёры и валидация** — [exam-theory.json](../src/content/foundations/exam-theory.json), [exam.ts](../src/content/foundations/exam.ts), [materials.test.ts](../src/content/foundations/materials.test.ts), [trainers.ts](../src/content/foundations/trainers.ts).

Интеграция с платформой находится в [общем каталоге](../src/content/index.ts), [типах материалов](../src/content/types.ts), [метаданных модулей](../src/content/modules.ts), [исходных уроках](../src/content/lessons.ts), [практике](../src/content/tasks.ts) и [интервью](../src/content/questions.ts).

За страницы и взаимодействия отвечают [ModulePage](../src/pages/module/ui/ModulePage.tsx), [LessonPage](../src/pages/lesson/ui/LessonPage.tsx), [Markdown](../src/shared/markdown/Markdown.tsx), [TaskWork](../src/widgets/task/ui/TaskWork.tsx), [QuestionWork](../src/widgets/question/ui/QuestionWork.tsx), [Interview](../src/widgets/interview/ui/Interview.tsx), [LibraryPages](../src/pages/library/ui/LibraryPages.tsx), [Resources](../src/pages/foundations-resources/ui/Resources.tsx), [Exam](../src/pages/foundations-exam/ui/Exam.tsx) и [Rubric](../src/features/assessment/ui/Rubric.tsx). Маршруты задаёт [AppRoutes.tsx](../src/app/router/AppRoutes.tsx). Общие элементы и оформление находятся в [StudyUI.tsx](../src/shared/ui/StudyUI.tsx), [study.css](../src/app/styles/study.css) и [foundations.css](../src/app/styles/foundations.css).

Схема профиля, перенос данных и подсчёт результатов находятся в [model.ts](../src/domain/model.ts), [storage.ts](../src/domain/storage.ts), [store.ts](../src/domain/store.ts) и [assessment.ts](../src/domain/assessment.ts). Подписи событий и агрегаты интерфейса задаёт [catalog.ts](../src/entities/course/lib/catalog.ts).

Инструкции доступны в [README](../README.md), [правилах разработки](../AGENTS.md) и [руководстве автора](content.md). Конфигурация запуска и сборки находится в [package.json](../package.json) и [vite.config.ts](../vite.config.ts).

## Проверки и ограничения

- Строгая проверка TypeScript и production-сборка завершились успешно.
- Прошли 33 проверки Vitest. В это число входят 9 проверок каталога. Проверены уникальность ID, ссылки, обязательные поля, ключи ответов, наличие критериев и распределение экзаменационных вопросов. [Каталог](../src/content/catalog.test.ts), [проверки модуля](../src/content/foundations/materials.test.ts), [экзамен и миграция](../src/domain/foundations.test.ts), [хранение и прогресс](../src/domain/progress.test.ts), [учебные компоненты](../src/app/Study.test.tsx).
- Прошли 6 сценариев Playwright в Chromium, включая восстановление конспекта старого профиля, ручное повторение, классификацию, самооценку, сдачу экзамена и повторный просмотр предыдущей попытки. [Основная навигация](../tests/dashboard.spec.ts), [сценарии модуля](../tests/foundations.spec.ts).
- Прямые ссылки на модуль, уроки, справочник, тренажёры и экзамен проверены также на собранной версии. На девяти маршрутах при ширине 390 пикселей основной документ помещается в экран.
- Профиль локальный. Для переноса используется JSON. Примеры магазина, банка и трекера служат учебными ситуациями. Пользовательский код проверяется по эталону и критериям; запуск в изолированном окружении остаётся отдельным этапом.

Для дальнейшего развития курса полезно сопоставить результаты первого экзамена с повторной попыткой и добавить новые варианты заданий по темам, в которых учащемуся трудно обосновать решение.
