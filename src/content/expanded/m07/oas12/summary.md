# Конспект: JSON Schema2020-12 в контрактном тесте

## Рабочая карта

| Вопрос | Механизм | Различающий пример |
|---|---|---|
| Присутствует ли имя? | Required на object | Нет amount vs amount:null |
| Каков JSON-тип? | Type | 100 vs "100" |
| Допустимо ли значение? | Minimum, enum, pattern | 99 vs100 при minimum100 |
| Запрещён ли неизвестный ключ? | Additional/unevaluated properties | Debug после композиции |
| Сколько ветвей успешно? | AllOf/anyOf/oneOf | 2 в пересечении number>=0/integer |
| Где целевая схема? | $id/$defs/$ref и resolver | Offline registry до compile |
| Не исправил ли runner данные? | Зафиксированные options и raw snapshot | Coercion/default/removal |
| Правилен ли эффект? | Отдельный business oracle | Обе дельты счетов |

Required не запрещает null сам по себе. Type с null не обходит enum. Properties не делает поле обязательным. Pattern может совпасть с подстрокой. UniqueItems относится к целым элементам, а не автоматически к их ID. AllOf не выполняет merge-наследование. Успех локального data validator не проверяет весь документ OpenAPI и не выбирает schema по фактическому HTTP.

## Доверенный запуск

```sh
node --test examples/learning/schema.node.ts
```

Команда проверяет три локальных механизма: presence/type без изменения исходных данных, пересечение oneOf/anyOf, unevaluatedProperties над allOf. Она не запускает введённый пользователем код, не делает реальный HTTP запрос и не доказывает полный OpenAPI contract. Открытые решения урока оцениваются по рубрике; собственный запуск отмечают отдельно и подтверждают фактическим выводом.

## Что приложить к дефекту

Сохраните исходный JSON, выбранную схему и версии ресурсов, dialect, версии validator/plugin, options, expected/actual и diagnostic. Для HTTP добавьте operation/status/media type. Для бизнес-ошибки — baseline, изоляцию, correlation и ожидаемый эффект. Compile/ref error записывайте отдельно от invalid instance. Не включайте реальные credentials; учебные fixtures синтетические.

## Проверка себя перед контрольной

1. Объясните разные причины отказа {}, amount:null и amount:"100".
2. Постройте пересечение двух ветвей и посчитайте oneOf.
3. Исправьте раннее закрытие allOf без выдуманного merge.
4. Покажите schema-valid ответ с ошибочным бизнес-эффектом.
5. Назовите конфигурацию, при которой default не вставляет значение, а format не проверяется.
6. Разделите неизвестный ресурс $ref и невалидную сумму.

Если ответ зависит от настройки, укажите её явно. Если допустимы несколько архитектур, назовите условия выбора. «Тест зелёный» без объекта проверки и конфигурации не завершает объяснение.

## Источники и связи

- [JSON Schema2020-12 Validation](https://json-schema.org/draft/2020-12/json-schema-validation) — типы и ограничения.
- [JSON Schema2020-12 Core](https://json-schema.org/draft/2020-12/json-schema-core) — dialect, ресурсы и applicators.
- [OpenAPI3.1.1 Schema Object](https://spec.openapis.org/oas/v3.1.1.html#schema-object) — контекст OAS, отличающийся от проверки всего документа.
- [Ajv JSON Schema versions](https://ajv.js.org/json-schema.html) — поддержка draft и класс Ajv2020.
- [Ajv formats](https://ajv.js.org/guide/formats.html) и [modifying data](https://ajv.js.org/guide/modifying-data.html) — включаемое поведение реализации.
- [Response и representation](/lessons/oas11), [presence/null](/lessons/oas13), [OpenAPI Lab](/modules/m07/openapi-lab).
