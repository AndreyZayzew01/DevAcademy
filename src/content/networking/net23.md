## Browser DevTools показывает разные границы

Когда пользователь сообщает «не загрузился перевод», откройте DevTools до воспроизведения и проверьте вкладки как совместные источники evidence. Детали интерфейса различаются между Chrome/Edge/Firefox и версиями; команды ниже описывают общий диагностический сценарий.

### Network

1. Включите запись, очистите список и выберите правильный frame/target. Проверьте filter, Preserve log и throttling; кэш можно отключить для controlled reload, но это изменит scenario.
2. Повторите действие и найдите request по method, host/path, initiator или correlation marker.
3. Сверьте статус, request/response headers, body, redirects, remote protocol/address и timing breakdown. Отсутствующий request может означать client-side failure или фильтр, а не недоступность сервера.
4. Сохраните waterfall/har только после очистки credentials, cookies, токенов, PII и sensitive query values.

Waterfall помогает поставить события по времени и увидеть DNS/connect/TLS/TTFB/content phases там, где browser показывает их отдельно. Timing включённые этапы меняются с cache hit, reused connection, protocol и browser. TTFB не равен чистой длительности backend.

### Console и Application

**Console** показывает JavaScript exception, blocked mixed content/CORS/CSP сообщения и app logs; он не заменяет Network. **Application/Storage** в Chromium DevTools может показать cookies, local/session storage, service workers и browser caches. Это client-side state, не доказательство server-side session state.

Условие: UI отправил logout, экран стал login, но старый cookie остался. Сверьте cookie attributes/удаление (значение замаскировать), затем повторите защищённый запрос. Ответ сервера покажет, отозвана ли server session по контракту.

## Безопасный defect evidence

В репорте оставьте build, browser/OS, время и timezone, user action, sanitized URL/method, allowlisted headers, очищенное body, response status, timing, Console error и correlation ID. Перед передачей HAR ищите synthetic secret string в файле и удаляйте ненужные записи. Не прикладывайте полный профиль/куки хранилища.

**Практика:** Network показывает 403, Console без ошибок, Application — активную viewer session. Опишите доказанные факты и два следующих теста роли/ресурса, не объявляя backend причиной до проверки authorization contract.

Источники: [Chrome DevTools — Network](https://developer.chrome.com/docs/devtools/network/reference/) · [Chrome DevTools — Application](https://developer.chrome.com/docs/devtools/application/) · [MDN — Firefox Network Monitor](https://firefox-source-docs.mozilla.org/devtools-user/network_monitor/).
