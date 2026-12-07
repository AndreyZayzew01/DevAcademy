## Что делает браузер между вводом адреса и экраном

Интервьюер спрашивает: «Что происходит после ввода адреса?» Не отвечайте механическим списком, не уточнив, открывается ли новая навигация, уже ли есть кэш и используется ли существующее соединение. Путь полезен как диагностическая карта, но реальный браузер оптимизирует его.

1. **Разбор URL.** Браузер определяет scheme, host, path, query и fragment, применяет правила навигации.
2. **Локальные источники и кэши.** В зависимости от профиля могут повлиять memory/disk cache, service worker, HSTS, HTTP cache, DNS cache и существующие соединения.
3. **DNS.** Если адрес не переиспользуется, resolver получает один или несколько адресов A/AAAA; результат зависит от resolver и TTL.
4. **Транспорт.** Browser выбирает доступный protocol/endpoint и устанавливает или использует существующее соединение. HTTP/3 использует QUIC; HTTP/1.1 и HTTP/2 обычно работают поверх TCP.
5. **TLS для защищённого соединения.** Проверяются параметры рукопожатия и сертификатная цепь в контексте имени/доверия, если соединение требует TLS.
6. **HTTP обмен.** Формируются method, request target/authority, headers и body; прокси, gateway или CDN могут обработать запрос по пути.
7. **Response и подресурсы.** Браузер обрабатывает status/headers/body, redirects, CSP и загрузку CSS, JS, изображений и API данных.
8. **Приложение и rendering.** HTML parsing, выполнение JS и layout приводят к UI. Получение 200 не гарантирует корректный DOM или бизнес-результат.

```diagram
URL parse → cache/service worker decision
DNS resolution (if needed) → address choice
Transport connect/reuse → TLS (if needed)
HTTP request → proxy/gateway → backend/dependencies
HTTP response/redirect → subresources and application code
DOM/layout/render → observable UI state
```

Условие диагностики: Browser Network показывает 900 ms total, а backend trace — 120 ms. Остаток может относиться к DNS/connect/TLS, прокси, очередям, передаче body, дополнительным запросам или клиентской обработке; сначала согласуйте временные границы и clocks.

## Что фиксировать в DevTools

Сохраняйте полный redirect chain, initiator, protocol, status, request/response headers, timing breakdown и cache indication, если доступны. Network waterfall показывает последовательность и длительности, но не всегда причинность. Не экспортируйте секретные Cookies/Bearer token без маскирования.

**Проверьте себя.** Почему повторное открытие вкладки не обязано запускать DNS и TLS заново? Потому что результаты/соединения могут быть переиспользованы. Для сравнения задайте явно cold/warm state и очистите только контролируемые browser data.

Источник: [MDN — How browsers load websites](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work) · [Chrome DevTools Network reference](https://developer.chrome.com/docs/devtools/network/reference/).
