## WebSocket открывает двунаправленный канал

**WebSocket** — message-based protocol для обмена в обе стороны по соединению, которое browser устанавливает через opening handshake. В HTTP/1.1 традиционный Upgrade handshake завершается ответом `101 Switching Protocols`; дальнейшие frames уже не являются обычными HTTP response bodies. Для HTTP/2/3 механизм bootstrap отличается; см. соответствующие стандарты.

После открытия client и server могут независимо отправлять text/binary messages. WebSocket не определяет бизнес-контракт: приложение задаёт JSON schema, sequence ID, acknowledgement, правила авторизации и повторной доставки.

```diagram
Client connects to secure WebSocket URL wss://chat.demo.test
Opening handshake validates protocol, origin and authentication context
Server accepts upgrade/extended connect according to HTTP version
Client and server exchange messages in both directions
Close handshake or network failure ends channel
Application reconnects and resumes by cursor/sequence if contract supports it
```

## Что проверить

- accepted/denied handshake, Origin и subprotocol;
- authentication при создании и authorization каждого прикладного действия;
- text/binary framing, schema, ограничения размера/rate и backpressure;
- штатное и неожиданное закрытие, heartbeat, idle timeout, proxy limits;
- reconnect, cursor, replay, duplicates и окончательное состояние UI.

Browser API close code `1006` сигнализирует abnormal closure и не передаётся как обычный close frame status. Он не говорит, кто вызвал разрыв. Сопоставьте timestamps, Network frames, server logs и proxy signals. HTTP `101` доказывает переход handshake по выбранному сценарию, но не успешное выполнение сообщения.

**Практика:** для чата отправьте synthetic message ID, потеряйте acknowledgement после server commit, переподключитесь и проверьте, что UI не создаёт дубликат. Не называйте доставку exactly-once, если contract не обеспечивает deduplication.

Источник: [RFC 6455 — WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455.html) · [RFC 8441 — WebSocket over HTTP/2](https://www.rfc-editor.org/rfc/rfc8441.html) · [WHATWG WebSockets](https://websockets.spec.whatwg.org/).
