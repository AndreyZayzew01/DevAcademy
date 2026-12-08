## Конспект: последовательность диагностики

1. Запишите origin страницы и URL API: scheme, host, эффективный port. Path не объединяет и не разделяет origin.
2. Зафиксируйте метод, явные headers и credentials mode. Не угадывайте cookie по флагу include.
3. Проверьте, нужен ли preflight и есть ли подходящее кэшированное разрешение.
4. Для OPTIONS сопоставьте статус, Allow-Origin, разрешённый метод и имена заголовков. Не требуйте cookie основного запроса в обычном preflight.
5. Определите, отправился ли основной запрос. При неопределённом результате операции проверьте состояние независимо.
6. Проверьте CORS основного ответа, включая ошибочный HTTP-статус. Успешный OPTIONS не завершает анализ.
7. Разделите доступность JSON и конкретных response headers. Для нужного X-Request-ID проверьте Expose-Headers.
8. Сравните frontend, gateway и server logs, удалив секреты. Назовите доказанный факт и оставшуюся неопределённость.

| Наблюдение | Корректный следующий шаг |
| --- | --- |
| GET 200 из APIRequestContext | Отдельно проверить page fetch нужного origin |
| OPTIONS 204, PUT отсутствует | Сопоставить полный список методов/заголовков и разрешений |
| POST был, page fetch отвергнут | Проверить основной ответ и состояние операции |
| JSON доступен, X-Request-ID null | Проверить exposure заголовка, а не повторять бизнес-запрос |
| Include и Allow-Origin * | Проверить точный origin и Allow-Credentials по контракту |
| Повторный PUT без OPTIONS | Исследовать preflight cache, не объявлять обход политики |

## Проверка без подсказки

Объясните, почему отрицательный результат fetch не означает откат POST. Приведите пример читаемого 401 и скрытого 200. Составьте различающиеся проверки CORS, ownership и cookie policy. Назовите, что докажет mock gateway и что потребует настоящего gateway.

## Источники и границы материала

- [WHATWG Fetch: CORS protocol](https://fetch.spec.whatwg.org/#http-cors-protocol) — нормативные алгоритмы и значения заголовков.
- [WHATWG Fetch: preflight](https://fetch.spec.whatwg.org/#cors-preflight-fetch) и [preflight cache](https://fetch.spec.whatwg.org/#cors-preflight-cache) — область разрешений и повторное использование.
- [RFC 9110: Vary](https://www.rfc-editor.org/rfc/rfc9110.html#name-vary) — вариация HTTP-ответа; отдельна от доверия к origin.
- [Playwright: network](https://playwright.dev/docs/network) и [APIRequestContext](https://playwright.dev/docs/api/class-apirequestcontext) — возможности инструмента. Версию проекта определяет package-lock, не номер в произвольном примере.

Все домены demo.test, данные и журналы этой темы синтетические. Реальный browser reference запускается отдельной командой `npx playwright test tests/cors-protocol.spec.ts --workers=1`; сохранённое в форме решение является текстовым ответом. Не отключайте web security ради получения ожидаемого результата.

Связанные темы: [cookies](/lessons/net15), [права доступа](/lessons/net16), [HTTP cache](/lessons/net18), [DevTools](/lessons/net23), [идемпотентность](/lessons/api19), [сеть в автотестах](/lessons/net25).
