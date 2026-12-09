## Что помнить

Переменная — имя и значение; scope — контекст доступности и приоритета; shadowing — перекрытие широкой записи узкой. В учебном Inspector обычный выбор: global → collection → environment → data → local, справа выше приоритет. Disabled исключается; пустая строка существует; missing остаётся отдельной ошибкой. Пример: environment x='env',data x='row' даёт source=data,value='row'.

| Действие | Что реально проверено |
| --- | --- |
| Посмотреть environment x | Конкретная область, не итоговая подстановка |
| Разрешить x в Inspector | Учебный resolver и сохранённый снимок |
| Simulation | Fixture и metadata, без HTTP/JavaScript |
| Browser declarative run | Локальный HTTP и metadata, без JavaScript events |
| Newman report | Внешний run по его условиям; импорт не новый run |

## Алгоритм диагностики

Зафиксировать runtime/run и выбранную среду. Собрать все кандидаты имени. Указать enabled, источник, перекрытия; секрет замаскировать. Отличить missing от пустого/невалидного значения. Проверить resolved request до mutation. После unset проверить fallback. После нового run заново получить временные prerequisites. Зафиксировать source evidence и пределы вывода.

Local scope не равен local value Postman v12. Inspector draft может сохраняться в профиле; runtime local Browser Runner начинается пустым на каждый вызов и доступен шагам этого вызова. Data row задаётся отдельно; environment клонируется. Runtime global в этой модели пуст. Полная совместимость App/Sandbox/Newman/CLI из этого не следует.

## Практика и воспроизводимость

Для повторения объясните: почему set environment не меняет resolved; как unset способен вернуть старый token; почему enabled=false отличается от value=''; что теряется между двумя run; почему исходный raw report нельзя публиковать с tokens.

В репозитории есть доверенные коллекции postman/testing-bank-smoke.postman_collection.json и postman/testing-bank-data.postman_collection.json. Команды `npm run postman:smoke` и `npm run postman:data` используют локальный harness, поднимают отдельный банк и создают отчёты; факт запуска и результат подтверждаются только текущим выводом команды. Эта публикация урока нового Newman запуска не заявляет. Сначала прочитайте postman/README.md. Не запускайте неизвестные scripts.

Связанные темы: pm08 auth, pm10 environments, соседняя тема Data-driven Testing, api19 retry и идентичность команды. [Postman Lab](/modules/m08/postman-lab).

Источники: [Variable scopes/values v12](https://learning.postman.com/docs/use/send-requests/variables/variables/), [Sandbox API](https://learning.postman.com/docs/tests-and-scripts/write-scripts/postman-sandbox-reference/pm-variables/), [Data files](https://learning.postman.com/docs/tests-and-scripts/running-collections/test-data/working-with-data-files/), [Newman](https://learning.postman.com/docs/reference/newman-cli/command-line-integration-with-newman/). Проверено 2026-12-09. Модель платформы: src/domain/postman.ts,postman-runner.ts,postman-workspace.ts; проектные команды:postman/README.md.
