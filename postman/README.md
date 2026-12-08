# Testing Bank Postman — учебные коллекции

Формат Collection v2.1, Newman 6.2.3, synthetic данные, Node 24.22+. Веб-лаборатория: `/modules/m08/postman-lab`. Не запускайте неизвестные scripts из сторонних коллекций этим runner без отдельной проверки.

## Воспроизводимая проверка без рабочей базы

```sh
npm ci
npm run postman:export
npm run postman:smoke
npm run postman:regression
npm run postman:banking
npm run postman:data
npm run postman:support
npm run postman:datasets
npm run postman:bugs
npm run postman:test
```

Команды одинаковы в PowerShell и Unix shell. Каждый harness поднимает собственный банк на случайном loopback-порту с in-memory SQLite и закрывает его в finally. Банковские сценарии создают отдельные test-support sessions. Рабочая SQLite не сбрасывается.

| Экспорт | Проверяемое поведение |
| --- | --- |
| smoke | login → runtime token → accounts |
| regression | auth + jobs + pagination + CRUD + contracts + banking, 60 HTTP / 82 assertions |
| auth | владелец, refresh, старый/revoked/expired token |
| crud | create/read/replace/patch/delete/read-deleted |
| contracts | JSON media type, Account schema, error schema |
| banking | transfer/create/read/replay/conflict/both balances/history; одновременно transfers и idempotency suite |
| data | 8 строк границ/типов/null/missing/same-account, JSON и CSV |
| pagination | страницы одного snapshot без потерь/дублей, search, invalid limit |
| jobs | pending/processing/cancel/completed/result/terminal conflict через virtual clock |
| bug-hunt | та же банковская suite против намеренного double-effect дефекта |

`postman:banking` запускает Reference и negative control. Его exit 0 означает: Reference прошёл И Bug Hunt обнаружил ожидаемые нарушения. Это не успешное прохождение defective коллекции. При обычном `newman run` failed assertions дают ненулевой exit, его нельзя подавлять в CI.

## Postman App / собственный локальный сервер

1. Импортируйте выбранный `testing-bank-*.postman_collection.json` и `banking.postman_environment.json` (для smoke — local environment).
2. В PowerShell задайте `$env:BANK_TEST_KEY='synthetic-local-key'`, в Unix — `export BANK_TEST_KEY='synthetic-local-key'`; затем `npm run bank:start`.
3. Выберите environment. baseUrl — `http://127.0.0.1:4010`, testKey должен совпадать с локальным ключом. Не публикуйте заполненный environment.
4. В Collection Runner выберите коллекцию. Для data — `validation-data.json` или `validation-data.csv`; для остальных dataset не требуется.
5. Просмотрите каждый HTTP response, tests и итоговые балансы. При ошибке повторяйте всю collection с новым isolated setup, не только mutation без prerequisites.

```sh
npx newman run postman/testing-bank-data.postman_collection.json -e postman/banking.postman_environment.json -d postman/validation-data.json --reporters cli,junit --reporter-junit-export postman/reports/data-junit.xml
```

Summary JSON в reports очищен и пригоден для импорта в платформу. Smoke также создаёт настоящий JUnit XML. Raw Newman JSON содержит request/response и потенциально tokens; проверяйте и очищайте до публикации. Подлинность импортированного файла сама платформа не подтверждает. Нулевое число assertions не доказывает успех.

`postman:datasets` выполняет roles/tokens/pagination/filter/sort/CRUD наборами, из которых созданы отдельные коллекции. `postman:bugs` проверяет девять пар Reference/Bug Hunt: каждый Reference должен быть без failures, каждый Bug Hunt — обнаруживать конкретный oracle без посторонних request/script/assertion errors. Намеренно слабый `testing-bank-incomplete` принимает только широкий 2xx и пропускает бизнес-проверки; его зелёный результат на defective банке — учебный пример плохого покрытия.

Готовые environment templates `local-reference` (4010) и `local-bug-hunt` (4011) не содержат выданных tokens/testKey. Bug collections могут создавать bug-hunt session и на Reference процессе: режим session задаётся явно, рабочая база не меняется.

CI-конфигурации `ci/github-actions.yml` и `ci/gitlab-ci.yml` — примеры для review, не запущенный внешний pipeline. Postman CLI не установлен и фактический CLI run не заявляется. Browser Runner не исполняет scripts: только явно поддержанные декларативные metadata; metadata не являются стандартным Postman API.

Newman имеет legacy dev dependencies: узкий override Handlebars 4.7.10 устраняет critical advisory; оставшиеся dev advisories перечисляются `npm audit`. Не применяйте force downgrade. Production audit проверяется отдельно; запускайте только доверенные учебные коллекции на synthetic локальном банке.

Экспорт: `npm run postman:export`. Импортируйте `testing-bank-smoke.postman_collection.json` и `local.postman_environment.json` в Postman, выберите окружение, запустите `npm run bank:start`, выполните коллекцию. Все credentials synthetic. accessToken изначально пустой: login устанавливает его, последний запрос удаляет.

Реальный запуск на работающем локальном банке:

```sh
npx newman run postman/testing-bank-smoke.postman_collection.json -e postman/local.postman_environment.json
```

Изолированная проверка без изменения рабочей базы: `npm run postman:smoke`. Она поднимает существующий банк на случайном порту с отдельной in-memory SQLite и сохраняет sanitized factual summary в reports/smoke-summary.json. Этот экспорт статистики не содержит raw request/response и credentials.

Формат — v2.1 JSON, Newman 6.2.3. Newman не поддерживает современные v3 collections; Postman CLI имеет отдельные команды запуска/миграции. CLI не запускался и его результат не выдаётся за проверенный.

Официальные источники: [Newman](https://learning.postman.com/docs/collections/using-newman-cli/installing-running-newman), [Environment variables](https://learning.postman.com/docs/use/send-requests/variables/environment-variables), [Postman CLI collections](https://learning.postman.com/docs/postman-cli/postman-cli-collections).
