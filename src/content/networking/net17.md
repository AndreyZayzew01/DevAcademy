## CORS — политика браузера на чтение cross-origin ответа

**Origin** — комбинация scheme, host и effective port. `https://app.demo.test` и `https://api.demo.test` имеют разные origin. **Same-Origin Policy** ограничивает script доступ к cross-origin данным. **CORS (Cross-Origin Resource Sharing)** позволяет server через response headers разрешить определённым browser origins читать ответ.

CORS — не серверная аутентификация и не firewall: `curl` или мобильный client обычно не применяют browser CORS. Сервис всё равно должен проверять credentials/permissions для каждого запроса.

## Preflight на примере

Условие: страница `https://app.demo.test` делает credentialed `PUT` на `https://api.demo.test/profile` с `Authorization` и JSON. Browser может сначала отправить `OPTIONS` preflight примерно с `Origin`, `Access-Control-Request-Method: PUT` и `Access-Control-Request-Headers`. Server отвечает разрешённым origin, method, headers и credentials. Только после допустимого ответа browser отправляет actual request. Изменённый method/header или разные origin могут дать отказ ещё до бизнес-обработки.

```diagram
Browser compares page origin and request target
Non-simple cross-origin request triggers OPTIONS preflight
Server returns allowed origin/method/headers/credentials policy
Browser evaluates CORS response headers
Only if allowed, browser sends actual request and exposes response to script
```

При credentials нельзя использовать `Access-Control-Allow-Origin: *`; server должен выдать конкретный разрешённый origin и корректно указать credentials. `Access-Control-Allow-Headers` сравнивают с requested headers, имена полей регистронезависимы. Cache policy и `Vary: Origin` важны для промежуточного кэширования.

## Как локализовать CORS ошибку

В DevTools проверьте Console и Network: был ли OPTIONS, что указано в `Access-Control-Request-*`, какой статус/headers вернул preflight, ушёл ли actual request. Если actual request не отправлен, backend бизнес-логика могла не вызываться. Если запрос отправлен, браузер всё равно может заблокировать чтение ответа. Не сохраняйте Authorization/Cookie в HAR без маскирования.

**Проверьте себя:** CLI успешно получает JSON, browser показывает CORS error. Это совместимо: CLI доказал доступ из своего контекста, не browser policy для origin страницы.

Источник: [WHATWG Fetch — CORS protocol](https://fetch.spec.whatwg.org/#http-cors-protocol) · [MDN — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS).
