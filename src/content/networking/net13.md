## Body — формат данных, а не «просто JSON»

Сервер и клиент должны согласовать, какие байты пришли, как их декодировать и по какой схеме проверять. **Payload/body** может отсутствовать или использовать разные media types. `Content-Type` сообщает формат представления, но не доказывает, что байты соответствуют ему.

### JSON

JSON поддерживает object, array, string, number, boolean и `null`. `undefined` и `NaN` не являются допустимыми JSON literals. Синтаксический parse — первый слой проверки; затем проверяются schema/types/ограничения, после них — бизнес-правила.

```json
{"accountId":"qa-42","amountMinor":1250,"currency":"TST"}
```

Пустое тело (0 bytes), JSON `null`, пустая строка `""` и `{}` — четыре различных входа. Тест должен сохранить точный input: отправитель не должен незаметно преобразовать строку суммы в число или удалить поле `null`.

### HTML forms и файлы

- `application/x-www-form-urlencoded` сериализует поля формы как encoded пары name/value. Повторяющиеся ключи возможны, если форма их отправляет.
- `multipart/form-data` разделяет body на части с boundary, полями и файловым содержимым. Если browser `fetch` отправляет `FormData`, обычно не устанавливайте `Content-Type` вручную: браузер должен выставить boundary, совпадающий с body.
- Binary upload требует проверки байтов/hash, размера, авторизации/ownership, server-side ограничения типа и доступности конечного файла; filename и MIME header сами не подтверждают формат.

```diagram
Клиент выбирает согласованный Content-Type
Сериализатор формирует body и разделители
Сервер выбирает parser по contract/media type
Синтаксис → schema/types → бизнес-валидация
Ответ содержит результат и проверяемое конечное состояние
```

**Тестировщику.** Для malformed JSON проверяйте отказ по контракту; для корректного JSON с неправильным типом — schema error; для валидной схемы с отрицательной суммой — бизнес-валидацию. Не выдумывайте status code, если его не задаёт API.

Источники: [RFC 8259 — JSON](https://www.rfc-editor.org/rfc/rfc8259.html) · [MDN — FormData](https://developer.mozilla.org/en-US/docs/Web/API/FormData) · [Fetch Standard — Body mixin](https://fetch.spec.whatwg.org/#body-mixin).
