## Кэш — это часть наблюдаемого ответа

HTTP cache может повторно использовать representation и экономить время/трафик. Это также создаёт риск устаревшего значения. **Freshness** отвечает, можно ли использовать сохранённый response без валидации сейчас; **validation** — условный обмен с server, который подтверждает или заменяет representation.

`Cache-Control: max-age=30` в примере задаёт срок свежести в пределах правил RFC. `Age` может сообщать возраст в shared cache; private/shared cache directives ограничивают, где ответ допустимо хранить. `no-cache` допускает хранение, но требует validation перед reuse; `no-store` запрещает сохранение кэшом согласно директиве. Эти термины нельзя менять местами.

## ETag и conditional requests

Server может вернуть validator `ETag: "v1"`. При повторной проверке client отправляет `If-None-Match: "v1"`. Если выбранная representation не изменилась, server может вернуть `304 Not Modified`; body обычно берётся из local cache. Если обновилась, приходит новый ответ, например 200 с новым ETag. `Last-Modified` и `If-Modified-Since` — временной validator; точность времени и параллельные изменения могут сделать ETag предпочтительнее.

```diagram
Client requests /accounts/42; server returns body + ETag "v1"
Browser caches representation according to Cache-Control
Fresh hit may return stored body without contacting origin
After freshness expires, client may send If-None-Match "v1"
Same representation → 304 + reuse stored body; changed → new 200 body/ETag
```

`Vary` сообщает, какие request fields выбирают вариант representation, например `Accept-Language`. Ошибочный cache key может показать пользователю другого языка или контекста неверный ответ. `Vary: Origin` может быть нужен для корректного кэширования CORS response. Баланс/персональные данные требуют осознанных private/no-store правил.

## Тестируйте кэш контролируемо

Задайте cold и warm scenario; сохраните запрос/ответ headers, возраст/validator, browser profile и cache layer. После обновления данных проверьте invalidation/conditional response и актуальное значение. Для security — разделение пользователей, ролей и tenants. Успех запроса из CLI не доказывает cache behavior браузера/CDN.

Network Lab моделирует freshness, ETag и 304 с виртуальным временем, но не реализует все RFC precedence и посреднические cache layers.

Источник: [RFC 9111 — HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111.html) · [RFC 9110, Conditional Requests](https://www.rfc-editor.org/rfc/rfc9110.html#section-13).
