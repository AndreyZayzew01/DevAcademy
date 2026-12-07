## HTTPS защищает канал при проверке peer

**HTTPS** — HTTP обмен, защищённый TLS. В упрощённом порядке client договаривается с server о параметрах, получает сертификатную цепочку и проверяет её для hostname в соответствии с trust store/policy. Затем устанавливается защищённый канал, внутри которого возможен HTTP обмен.

```diagram
Browser opens HTTPS origin api.demo.test
ClientHello предлагает поддерживаемые параметры и сообщает server name
ServerHello выбирает общий вариант и предъявляет certificate chain
Client проверяет trust chain, срок действия и hostname/SAN
TLS handshake завершается и формируются ключи канала
HTTP request/response обмениваются внутри защищённого соединения
```

**Certificate** связывает публичный ключ и идентичность по правилам инфраструктуры сертификатов. Имя сервера проверяется по Subject Alternative Name (SAN), а цепочка должна вести к доверенному корню по клиентской политике. Прокси или API gateway может завершить TLS раньше backend; тогда внутренняя связь — отдельная граница, которую нужно оценить в threat model.

TLS снижает риск чтения/изменения данных в пути и помогает аутентифицировать server при корректной проверке. Он не подтверждает, что backend посчитает правильный баланс, что пользователь имеет роль operator или что операция выполнилась ровно один раз. HTTPS не делает endpoint автоматически безопасным.

## Ошибки и QA диагностика

Истёк сертификат, hostname mismatch, недоверенный root, неподдерживаемый набор параметров и системное время — разные гипотезы. Запишите hostname/SNI, дату, browser/OS, цепочку и точный error; проверьте сертификат на том же клиентском окружении. Успешный TCP connect без TLS completion ещё не означает, что HTTP request дошёл.

Не отключайте проверку сертификата как «фикс теста». Для воспроизводимого negative case применяйте изолированную synthetic fixture; не меняйте глобальные часы разработчика и не отправляйте реальные credentials через недоверенный endpoint.

**Проверьте себя.** Почему при сертификатной ошибке у запроса может не быть HTTP status? Потому что HTTP exchange происходит внутри TLS после согласования; handshake мог остановить отправку до формирования HTTP ответа.

Источники: [RFC 8446 — TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) · [RFC 9525 — Service Identity](https://www.rfc-editor.org/rfc/rfc9525.html) · [MDN — Transport Layer Security](https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security).
