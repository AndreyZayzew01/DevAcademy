## Конспект перед практикой

| Что наблюдаем | Чего это ещё не доказывает |
| --- | --- |
| Publisher confirm | Routing в нужную очередь и бизнес-эффект consumer |
| Consumer ack | Атомарность произвольного внешнего SQL/email без механизма |
| Kafka offset commit | Удаление записи или завершение внешнего update |
| Порядок в partition | Порядок завершения параллельных callbacks |
| Независимая group | Бесконечное хранение истории |
| Outbox row | Единственная downstream delivery |
| Unit safeCommitOffset | Реальное ownership/rebalance/client recovery |

## Алгоритм ответа Middle AQA

1. Назовите модель: topic/partition/group либо exchange/binding/queue и конкретный протокол.
2. Задайте источник event ID, handler scope, исходное состояние и ожидаемый эффект.
3. Укажите durable границу и момент подтверждения.
4. Вставьте управляемый сбой до и после этой границы.
5. Выполните restart/replay по согласованному механизму.
6. Сравните конечное состояние и число эффектов, не только transport status.
7. Зафиксируйте deadline, correlation, cleanup и предел вывода.

В новой практике есть два накопительных кейса и отдельная контрольная. Для SQL/Outbox предварительно нужны arch17/arch18; условия задач отдельно задают контракт. Открытые ответы — самооценка, код редактора не запускается. Команда `node --test examples/learning/broker.node.ts` исполняет доверенный локальный алгоритм; это не является запуском Kafka или RabbitMQ.

## Источники и область применения

- [KafkaConsumer4.1](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html): position, commit, группы и ограничения клиента.
- [Kafka design4.1](https://kafka.apache.org/41/design/design/): хранение и границы гарантий.
- [RabbitMQ4.4: confirms](https://www.rabbitmq.com/docs/confirms): publisher confirms и consumer acknowledgements в описанном AMQP0-9-1 контексте.
- [RabbitMQ exchanges](https://www.rabbitmq.com/docs/exchanges) и [publishers](https://www.rabbitmq.com/docs/publishers): routing и unroutable policies.

Это ссылки на конкретно изученную документацию, а не обещание идентичной конфигурации всех версий и queue types. В репозитории есть учебная Architecture Lab и локальные алгоритмические тесты; реальный Kafka/RabbitMQ cluster этим блоком не разворачивается. До заявления о клиентской интеграции требуется отдельный стенд и отчёт запуска.

Повторите без эталона: почему ранний ack опасен; почему поздний ack требует защиты повтора; где кончается Outbox guarantee; почему safe offset может быть меньше наибольшего completed; какие наблюдения отличают producer spike от медленной БД.

### Контрольная работа по брокерам

Сначала определите, какие позиции чтения независимы у двух групп. Затем найдите первую незавершённую запись и объясните выбор позиции для возобновления обработки. В последней задаче оформите отчёт о повторном изменении проекции. Приложите идентификатор события, значение счётчика до обработки и результаты обеих доставок. Отдельно укажите, какое правило определяет ожидаемое число изменений.
