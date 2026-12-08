# Testing Bank API

Рабочий локальный учебный API: Node.js 24.22+, TypeScript, SQLite, Ajv 2020-12, OpenAPI 3.1.1 и локальный Swagger UI.

Из корня репозитория:

```sh
npm run bank:start
npm run dev
```

API: http://127.0.0.1:4010. UI: /modules/m06/api-lab. Swagger: /docs на API server. Login: alice/bob/admin с synthetic password demo-only.

Для test support до запуска в PowerShell задайте `$env:BANK_TEST_KEY='local-training-key'`. В API Lab укажите этот ключ и создайте отдельную сессию через Test Data Manager, затем войдите. Reset доступен только для выбранной in-memory сессии: рабочая SQLite и пользовательский профиль сохраняются.

Для отдельного Bug Hunt процесса: `$env:BANK_MODE='bug-hunt'` и `npm run bank:start` (порт 4011, отдельный файл). Обе среды слушают только loopback. Для возврата: `$env:BANK_MODE='reference'`.

[Полный контракт, endpoint-таблицы, требования, reset/seed, роли, дефекты и ограничения](CONTRACT.md).

Проверки: `npm run bank:typecheck`, `npm run bank:test`, `npm run bank:test:api`. Тесты изолированы от рабочих файлов. Перед API browser suite освободите порт 4010; она запускает свой in-memory сервер.
