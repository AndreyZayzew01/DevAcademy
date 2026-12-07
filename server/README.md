# Testing Bank — первый вертикальный сценарий

Требуется Node.js 24.22+ для TypeScript stripping и встроенного `node:sqlite`. Из корня: `npm run bank:start`. Сервер слушает только `127.0.0.1:4010`. Файл `.bank-data/reference.sqlite` сохраняет данные между запусками; учебный профиль браузера от него независим.

В PowerShell для отдельной дефектной среды: `$env:BANK_MODE='bug-hunt'`, затем `npm run bank:start`. Она использует порт 4011 и отдельный файл SQLite. Возврат: `$env:BANK_MODE='reference'`. Для нового эксперимента используйте новый Idempotency-Key. Автоматического сброса существующей базы при запуске нет.

## Контракт v0.1

Все данные синтетические. `alice / demo-only` и `bob / demo-only` — только учебные credentials. POST `/api/v1/auth/login` возвращает opaque token с TTL 1 час. Остальные маршруты требуют `Authorization: Bearer <accessToken>`.

- GET `/health` — состояние и режим.
- GET `/api/v1/auth/me` — текущий пользователь.
- GET `/api/v1/accounts` — счета владельца.
- GET `/api/v1/accounts/{id}` — собственный счёт; чужой/отсутствующий даёт 404.
- GET `/api/v1/transfers` — переводы текущего инициатора.
- POST `/api/v1/transfers` — перевод с обязательным `Idempotency-Key`.

Тело перевода: `{"fromAccountId":"A001","toAccountId":"B002","amount":10000}`. **Все суммы в копейках**, RUB, комиссия 0. Начальные балансы: A001 alice 1 000 000 коп., A003 alice 200 000 коп., B002 bob 300 000 коп.

- BANK-AMOUNT-01: integer amount от 10 000 до 15 000 000 коп. включительно; строка не преобразуется в число.
- BANK-OWNER-01: списание только со своего счёта; получатель должен существовать; счета различны.
- BANK-BALANCE-01: баланс не отрицательный; сумма балансов сохраняется.
- BANK-ATOMIC-01: debit/credit/transfer/idempotency record фиксируются одной SQLite-транзакцией `BEGIN IMMEDIATE`; ошибки откатывают все изменения.
- BANK-IDEM-01: ключ scoped на пользователя, повтор того же payload возвращает 200 с прежним ID, первый вызов 201, изменённый payload даёт 409. TTL ключа в v0.1 не ограничен; это учебный контракт.

Дефектная среда намеренно не дедуплицирует ключи (BUG-IDEM-001). Два одинаковых POST списывают дважды. Она не меняет Reference и профиль платформы.

Ошибки: 400 invalid JSON, 401 authentication, 404 account/route, 409 funds/key conflict, 413 >64 KiB body, 415 media type, 422 invalid transfer. В ответе только `code`, без SQL/stack. CORS разрешает только локальный Vite port 5173; сервер не является proxy для произвольных URL.

`npm run bank:test` запускает реальные HTTP-тесты на случайном loopback порту и изолированных in-memory базах. `npm run bank:test:api` запускает эталонный Playwright APIRequestContext тест конкурентного повтора: один ID, один debit/credit и одна запись истории. `npm run bank:typecheck` проверяет strict TypeScript backend. Рабочие SQLite-файлы тестами не затрагиваются.

Источники: [Node SQLite](https://nodejs.org/api/sqlite.html), [SQLite transactions](https://www.sqlite.org/lang_transaction.html), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html).

Ещё не реализованы refresh/logout, CRUD пользователей, jobs, reset/seed endpoints, rate limiting, OpenAPI/Swagger и прочие дефекты полного ТЗ. Это первая рабочая вертикаль, а не завершение этапа 7.
