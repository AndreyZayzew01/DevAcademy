## Семантика HTTP и wire protocol — разные уровни

**HTTP/1.1** передаёт сообщения текстовым форматом с request line/status line и headers, а соединения обычно persistent. **HTTP/2** сохраняет HTTP semantics, но использует binary framing, multiplexed streams и HPACK header compression. **HTTP/3** переносит HTTP semantics на QUIC streams поверх UDP и применяет QPACK.

| Версия | Типичный transport/framing | QA контекст |
|---|---|---|
| HTTP/1.1 | TCP; текстовая message syntax | Keep-alive, framing/body length, connection reuse |
| HTTP/2 | TCP; бинарные frames и streams | Multiplexing; потеря TCP segment может задержать streams этого connection |
| HTTP/3 | QUIC поверх UDP; HTTP frames внутри QUIC streams | Разделение transport streams и connection migration properties QUIC |

Это типичные стандартизованные отображения, а не гарантия negotiated protocol в конкретном браузере. ALPN, сервер, CDN, VPN и policy могут выбрать иное. QUIC сам обеспечивает transport reliability; не приписывайте отсутствие надёжности только тому, что под ним UDP.

```diagram
HTTP request semantics (method, authority, path, fields, content)
HTTP/1.1: message syntax → TCP byte stream
HTTP/2: frames/streams + HPACK → TCP connection
HTTP/3: frames + QPACK → QUIC streams → UDP/IP
```

**Multiplexing** уменьшает необходимость открывать много независимых HTTP/1.1 соединений, но не отменяет server queues, congestion, backend latency или все head-of-line effects. HTTP/2 streams делят TCP byte stream; packet loss может задержать передачу всего TCP connection. QUIC изолирует доставку между streams лучше, но конкуренция за connection/network capacity сохраняется.

В DevTools смотрите negotiated protocol/version, remote address, timing, TLS/connection reuse, response headers и cache. Для сравнительного теста фиксируйте payload, concurrency, browser, cold/warm state, серверный build и network profile; повторяйте замеры и сравнивайте распределения. Один быстрый request не доказывает превосходство версии.

Источники: [RFC 9112 — HTTP/1.1](https://www.rfc-editor.org/rfc/rfc9112.html) · [RFC 9113 — HTTP/2](https://www.rfc-editor.org/rfc/rfc9113.html) · [RFC 9114 — HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html) · [RFC 9000 — QUIC](https://www.rfc-editor.org/rfc/rfc9000.html).
