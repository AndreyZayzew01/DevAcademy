## Headers передают метаданные

**HTTP field (header)** — имя и значение метаданных сообщения. В HTTP/1.1 привычная текстовая запись выглядит `Name: value`; в HTTP/2 и HTTP/3 поля передаются внутри другого framing. Имя поля регистронезависимо (`content-type` и `Content-Type` — одно имя по правилам HTTP), но не следует без отдельного правила изменять регистр или пробелы в значении.

| Поле | Роль | Практическая проверка |
|---|---|---|
| `Content-Type` | Тип текущего содержимого | Согласуется ли parser/body? |
| `Accept` | Предпочтительные типы ответа | Как сервер выбирает representation? |
| `Authorization` | Сведения для доступа | Замаскирован ли секрет в evidence? |
| `Cache-Control` | Директивы кэширования | Проверены ли freshness/revalidation? |
| `ETag` / `If-None-Match` | Validator и условный запрос | Ожидаем ли 304 и сохранённое тело? |
| `Origin` | Origin контекста browser request | Разрешает ли CORS policy это значение? |
| `Set-Cookie` | Инструкция браузеру создать cookie | Проверены ли Path/Secure/SameSite/expiry? |

**Content negotiation** согласует представление: например, клиент отправляет `Accept: application/json`, а ответ содержит JSON и `Content-Type: application/json`. При несовместимости возможны 406/415 по договору API. Не делайте вывод только по header: проверьте body bytes и фактическую реакцию клиента.

## Повторяющиеся поля и защита данных

Некоторые поля допускают list-style объединение, но это не универсально. Повторные `Set-Cookie` нельзя механически сводить к одной comma-separated строке: используйте API браузера/инструмента, которое сохраняет каждое cookie отдельно. Вообще сохраняйте исходные пары и объединяйте только там, где это разрешает грамматика поля.

Перед экспортом Network evidence удаляйте или маскируйте `Authorization`, `Cookie`, `Set-Cookie`, API keys и sensitive query values. Для воспроизводимого бага оставьте метод, безопасный URL, allowlisted headers, очищенное body, status, timing и correlation ID. Проверяйте итоговый export на synthetic secret.

**Практика.** Исправьте assertion, который чувствителен к регистру header имени; затем покажите, как проверить два `Set-Cookie`, не раскрывая значения в отчёте.

Источники: [RFC 9110, Section 5 — Fields](https://www.rfc-editor.org/rfc/rfc9110.html#section-5) · [RFC 9111 — HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111.html) · [Fetch Standard — Headers](https://fetch.spec.whatwg.org/#headers-class).
