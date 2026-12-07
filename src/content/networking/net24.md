## Ищите последний подтверждённый этап

Диагностический код — symptom, не обязательно root cause. Полезный ответ сообщает: что наблюдалось, что пока неизвестно, какую следующую проверку выбрать и какие альтернативы она различит.

| Симптом | Последний факт | Следующая область и evidence |
|---|---|---|
| `ERR_NAME_NOT_RESOLVED` | Browser не получил пригодный адрес | hostname, resolver, hosts, DNS cache, A/AAAA, resolver logs |
| `ECONNREFUSED` | Соединение активно отклонено на endpoint | address family, listener/port, container mapping, firewall/path |
| connect timeout | Не пришёл ожидаемый исход до deadline | route/firewall/loss/load, timestamps на обоих концах |
| certificate/handshake error | TLS setup не завершился | hostname/SAN, chain, trust store, clock, SNI, protocol offer |
| CORS console error | Browser не разрешил script читать response | OPTIONS, requested/allowed origin/method/headers, actual request |
| HTTP 401/403 | HTTP response наблюдался | credentials vs permissions, role/scope, API contract |
| HTTP 502/504 | Gateway/proxy сообщил ошибку в цепочке | upstream status, timeout budget, dependency traces/logs |
| valid HTTP + wrong UI | Response дошёл, UI результат не ожидаемый | JSON parse, schema, state update, Console/React error |
| stale value | Client/cache показал сохранённое представление | Cache-Control/ETag/Age/Vary, user separation, invalidation |

`ECONNREFUSED` и timeout различаются наблюдением, но не всегда называют причину. HTTP 500 может прийти от gateway. CORS может скрыть response от page script, даже если server ответил. Timeout mutation оставляет исход неизвестным и требует operation status/идемпотентного повторения по contract.

## Практический алгоритм

1. Запишите окружение, build, browser, timestamp/timezone и точную операцию.
2. Проверьте, сформировал ли UI запрос; затем DNS, connect, TLS и HTTP — до последнего успешного этапа.
3. Сопоставьте client time с correlation/trace ID, proxy и backend logs, если доступны.
4. Запишите гипотезы и следующий тест, который их различает; redacted evidence приложите без токенов.
5. После изменения окружения или retry проверьте конечное состояние, а не только зелёный ответ.

Если access к server logs отсутствует, укажите ограничение доказательства и передайте команде безопасный correlation ID. Не притворяйтесь, что DevTools один установил root cause.

Network Diagnostics Trainer использует девять синтетических слоёв, получает score только за совпадение диагностической гипотезы и показывает объяснение.

Источники: [MDN — CORS errors](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS/Errors) · [Chrome DevTools Network reference](https://developer.chrome.com/docs/devtools/network/reference/) · [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html).
