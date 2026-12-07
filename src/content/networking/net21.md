## Server push: SSE, polling и WebSocket

Для страницы статуса задания клиенту нужны обновления. Если сервер лишь сообщает новые состояния, **SSE (Server-Sent Events)** может быть проще двунаправленного WebSocket. **Short polling** периодически задаёт новый HTTP запрос. **Long polling** удерживает запрос до события или timeout, после ответа клиент запрашивает следующий. Выбор зависит от freshness, browser/infrastructure support, числа соединений и требований взаимодействия.

| Подход | Направление | Жизненный цикл | Риски и проверки |
|---|---|---|---|
| SSE / EventSource | Server → client | HTTP event stream, reconnect | Proxy buffering/idle timeout, Last-Event-ID, replay gaps |
| Short polling | Request/response по расписанию | Много коротких запросов | Нагрузка, задержка до следующего poll, backoff |
| Long polling | Server отвечает при событии/timeout | Долгий request, затем новый | Connection limits, timeout, repeated empty polls |
| WebSocket | Двунаправленно | Persistent framed channel | Authorization/message policy, reconnect/cursor |

SSE сообщения могут включать `id`, `event` и `data`. При reconnect browser может послать `Last-Event-ID`; server должен иметь подходящую историю, иначе cursor gap не восстановится. Идентификатор event помогает найти продолжение, но сам не обещает exactly-once application effect.

```diagram
Client subscribes through EventSource / HTTP stream
Server emits event id 42 and client updates view
Connection drops before client records completion
Browser reconnects with Last-Event-ID according to API
Server replays available events; client deduplicates by stable ID
```

Для polling оцените request rate: условно, 1 000 клиентов каждые 2 секунды дают около 500 requests/s при синхронной частоте; рассинхронизация распределит пики, но не уменьшит среднюю частоту без изменения интервала. Не выбирайте интервал без требования свежести и серверного бюджета.

Симулятор Network Lab сравнивает event cursor и число запросов, но не открывает реальные соединения и не замеряет throughput серверной инфраструктуры.

Источники: [WHATWG Server-Sent Events](https://html.spec.whatwg.org/multipage/server-sent-events.html) · [MDN — Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).
