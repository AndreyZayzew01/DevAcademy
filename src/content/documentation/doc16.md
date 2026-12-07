## Issue tracker связывает работу команды

**Issue Tracking** управляет запросами и работой, **Bug Tracking** — конкретными дефектами, **Task Management** — задачами и планом. Backlog — упорядоченный объём ожидающей работы; workflow — настраиваемые состояния/переходы. Epic, Story, Task, Sub-task, Bug — типы рабочих элементов, смысл зависит от конфигурации.

Карточка обычно содержит ID, тип, title, description, reporter, assignee, status, labels, component, sprint и связи. Комментарии фиксируют уточнения, issue links связывают relates/blocks/duplicates. Bug Triage рассматривает влияние, риск, приоритет, дубликаты и дальнейшее действие; Sprint Planning выбирает работу с учётом ёмкости и целей.

Jira Query Language — язык поиска Jira, не универсальный стандарт issue tracker. Например `project = DEMO AND status = Open ORDER BY priority DESC` фильтрует учебный backlog в Jira; другой продукт использует собственный синтаксис. GitHub Issues, GitLab Issues и YouTrack тоже имеют свои модели, поля, поисковые и workflow-возможности.

Тренируйтесь на общей доске Defect Management, не создавая отдельную конкурирующую систему дефектов. Связывайте дефект с requirement, тест-кейсом или CI failure, но не вставляйте в описание токен/секрет. Перед передачей между проектами сохраните историю и проверьте целостность ссылок.

Документация официальных продуктов описывает версионируемые функции; обучающие задания здесь обобщают принцип, а не утверждают идентичность экранов. Перед использованием функций в рабочем проекте сверяйте план/редакцию продукта и права.

**Шпаргалка:** issue — объект командной работы; status — согласованное состояние; link — отношение; комментарий — контекст решения, но не замена структурированным полям.

Источники: [Jira JQL](https://support.atlassian.com/jira-software-cloud/docs/use-advanced-search-with-jira-software-query-language-jql/), [GitHub Issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/about-issues), [GitLab Issues](https://docs.gitlab.com/user/project/issues/), [YouTrack search](https://www.jetbrains.com/help/youtrack/cloud/search-and-command-attributes.html).
## Связь тестовых материалов с issue tracker

```diagram
Требование / test case / run в тестовом пространстве
Создание defect с воспроизводимыми фактами и ссылками
Issue tracker: владелец, workflow, Severity/Priority, решение
Изменение статуса сохраняет историю и причину
Retest связывает исправление с новым результатом
```
