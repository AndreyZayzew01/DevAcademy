## Смысл и назначение

Required и nullable независимы: обязательное поле может допускать null; необязательное поле может запрещать null, если присутствует. Тип null не равен отсутствию свойства.

**Presence vs nullability** — английское название изучаемого механизма. Он помогает сделать взаимодействие между потребителем и поставщиком API проверяемым. Разделяйте документ, реализацию и фактические данные: они могут расходиться.

## Разбор ситуации

Сравните {}, {balance:null}, {balance:1}, {balance:"1"} для всех четырёх комбинаций.

Работаем только с локальным Testing Bank и synthetic данными. Контракт банка — OpenAPI 3.1.1 в server/openapi.ts. Swagger UI получает его через /openapi.json; редактор OpenAPI Lab меняет отдельную копию. Все денежные поля — integer копейки RUB, комиссия нулевая. Исходные балансы фиксируйте в новой isolated session, иначе ранее выполненные переводы изменят expected.

## YAML: изучаемый фрагмент

```yaml
type: object
required: [balance]
properties:
  balance: {type: [number, "null"]}
```

Фрагмент иллюстрирует выбранную конструкцию и не является самостоятельной полной спецификацией. Поместите его в соответствующее место учебной копии документа, проверьте дерево и ссылки. Не смешивайте Schema Object, Reference Object и Operation Object.

## Связь документа и HTTP

```diagram
Согласовать бизнес-правило и единицы измерения
Найти method + path и operationId в документе
Определить параметры, media type и schema
Сформировать HTTP запрос с synthetic credential
Выбрать response description по фактическому status
Выполнить runtime validation и отдельный business assert
Зафиксировать source/version, observation и ограничения вывода
```

Базовый реальный пример для сравнения с фрагментом — чтение счёта после login alice:

```http
GET /api/v1/accounts/A001 HTTP/1.1
Authorization: Bearer <synthetic-access-token>
Accept: application/json
```

Ожидается HTTP 200 и Account representation. Поля balance/currency/status должны пройти каноническую schema. При первом чтении seed баланс равен 1000000 коп.; это отдельное бизнес-условие, не следствие общего minimum:0. В Lab сначала выберите реальную операцию, а учебные схемы композиции проверяйте отдельно от live Bank DTO.

## Что является корректным результатом

Отсутствующее required не проходит, допустимый null проходит union, строка не coercion.

Неправильный подход: **Считать optional свойство автоматически nullable.**

Подготовьте минимальное различие, которое проверяет именно изучаемое условие. Например, для presence меняйте наличие поля, для type — тип, для oneOf — число совпавших ветвей, для response — status или media type. Не меняйте все значения одновременно: иначе причина отказа станет неоднозначной.

## Проверки и автоматизация

1. Сохраните версию/копию исходного документа и согласованное требование.
2. Проверьте синтаксис и структурные сообщения отдельно от бизнес-замечаний.
3. Разрешите schema refs и проверьте явно поддерживаемые constructs. Unsupported Feature не является успешным результатом.
4. Проверьте положительный пример и один адресный negative case, затем прочитайте точный instancePath/schemaPath/constraint в диагностике.
5. Для live API добавьте business oracle: ownership, дельты счетов, историю операции или допустимый job transition.

Работающие примеры находятся в server/openapi.node.ts и server/api-tests. Команды: npm run openapi:test, npm run bank:test:api, npm run openapi:types. Generated TypeScript — compile-time помощь; фактический HTTP JSON всё равно проходит runtime validator.

## Практика и самопроверка

В заданиях урока есть объективный выбор, разбор YAML, исправление документа, проектирование контрактного теста, код и анализ рисков. Для открытого решения допускаются альтернативы при явных preconditions и границах доказательства. Сначала сохраните свою попытку, затем сравните с эталоном. Открытие решения не засчитывает найденный дефект.

Критерии достаточного ответа: понятие объяснено без смешения уровней; правильно выбрана операция/schema; expected следует из контракта; evidence воспроизводимо; указано, что нельзя вывести из одной схемной проверки.

## Шпаргалка

- Конструкция: Presence vs nullability.
- Ожидание: Отсутствующее required не проходит, допустимый null проходит union, строка не coercion.
- Частая ошибка: Считать optional свойство автоматически nullable.
- Практика: [OpenAPI Lab](/modules/m07/openapi-lab), [REST API](/modules/m06), [HTTP](/modules/m05).

[Первичный источник](https://json-schema.org/understanding-json-schema/reference/object#required). [OpenAPI 3.1.1](https://spec.openapis.org/oas/v3.1.1.html).
