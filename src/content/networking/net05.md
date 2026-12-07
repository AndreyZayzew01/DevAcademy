## DNS находит адрес по имени

Пользователь вводит `api.testing-bank.example`. **DNS (Domain Name System)** — распределённая система имён и записей. **Hostname/domain name** — имя узла/домена; **resolver** отвечает на запрос клиента. Часто stub resolver передаёт запрос рекурсивному resolver, который проверяет собственный кэш и при cache miss получает делегации от root и TLD уровней, после чего обращается к authoritative DNS серверам зоны.

```diagram
Browser/application asks the configured resolver for A/AAAA
Recursive resolver checks an unexpired cache entry
On cache miss it follows root → TLD → authoritative delegation
Authoritative server returns a record or DNS result code
Resolver caches the answer according to TTL / negative caching rules
Client chooses an address and continues to connect to the service
```

Типичные записи: `A` — IPv4, `AAAA` — IPv6, `CNAME` — alias, `MX` — почтовые серверы, `TXT` — текстовые данные для прикладных задач, `NS` — серверы зоны. Полный набор и ограничения задаются спецификациями DNS; запись сама не подтверждает доступность сервиса.

**TTL (Time To Live)** ограничивает срок обычного кэширования конкретной записи. После изменения authoritative записи клиенты могут видеть старое значение, пока живы кэши, либо получать отрицательный кэшированный ответ. Очистка одного локального кэша не обязательно сбрасывает кэш рекурсивного resolver или браузера.

## Различайте типы отказа

- **NXDOMAIN** сообщает, что запрошенное имя не существует в DNS контексте ответа.
- **SERVFAIL** сообщает о неудачной обработке DNS-запроса сервером.
- **Timeout / DNS lookup failure** — наблюдаемая программой невозможность получить ответ вовремя; resolver может быть недоступен или потерян путь.
- Успешный DNS ответ не означает, что TCP порт открыт, TLS принят или HTTP endpoint существует. HTTP 404 возникает позже, после HTTP обмена.

Для учебной среды можно выполнить `nslookup api.example.test` или `dig api.example.test A`; результат зависит от выбранного resolver и локальной конфигурации. Проверяйте `/etc/hosts` или системный hosts-файл: локальная запись может обойти обычный DNS путь. Команды показывают DNS наблюдение, но не заменяют connect/TLS/HTTP тест.

На следующем уроке измените запись и TTL виртуального резолвера, затем сравните Cache Hit, Cache Miss и NXDOMAIN. Модель не отправляет настоящий DNS трафик.

Источники: [RFC 1034 — DNS Concepts](https://www.rfc-editor.org/rfc/rfc1034.html) · [RFC 1035 — DNS Implementation](https://www.rfc-editor.org/rfc/rfc1035.html) · [RFC 2308 — Negative Caching](https://www.rfc-editor.org/rfc/rfc2308.html) · [RFC 9499 — DNS Terminology](https://www.rfc-editor.org/rfc/rfc9499.html).
