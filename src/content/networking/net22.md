## Webhook — входящий HTTP callback события

**Webhook** — способ, при котором provider отправляет HTTP request на endpoint подписчика при событии. Пример: платежный provider уведомляет учебный магазин об изменении статуса транзакции. Это асинхронный внешний вызов, поэтому серверный timeout/потеря acknowledgement может привести к повторной доставке.

```diagram
Provider forms event ID and signed payload
Provider POSTs webhook to subscriber endpoint
Receiver validates signature over provider-defined raw bytes
Receiver stores event ID / inbox record and applies one business effect
Receiver returns acknowledgement according to provider contract
If acknowledgement is lost, provider may retry the same event ID
Receiver deduplicates the retry and acknowledges without repeating effect
```

Подпись подтверждает целостность/владение ключом в рамках конкретного механизма, а не правильность бизнес-события. Следуйте документированной схеме provider, проверяйте timestamp/replay policy и используйте криптографическую библиотеку; самостоятельно нормализованный JSON может изменить байты, подписываемые алгоритмом.

Для **idempotent consumer** нужен стабильный event ID и дедупликация, согласованная атомарно с бизнес-эффектом (например, inbox table + transaction). Повтор того же event после commit не должен создавать вторую проводку. Обработчик может подтвердить приём до фоновой обработки, если контракт provider позволяет; конечный state тогда наблюдается отдельно.

Тест-кейсы: валидная/невалидная подпись, expired/replayed timestamp, повтор после потерянного ACK, два параллельных одинаковых event ID, неправильный порядок событий, transient 5xx и исчерпание retry/dead-letter budget. Проверяйте event status, один effect, безопасную диагностику и отсутствие секретов в логах.

В Network Lab webhook simulator фиксирует synthetic event IDs и демонстрирует commit-before-ack-loss и deduplication. Он не запускает сервер и не генерирует реальную подпись.

Источник: [Stripe — Webhooks](https://docs.stripe.com/webhooks) (практика конкретного провайдера) · [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html).
