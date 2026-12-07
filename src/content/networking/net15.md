## Browser cookie и server session — не одно и то же

**Cookie** — небольшое поле, которое server может передать через `Set-Cookie`, а browser хранит и отправляет в подходящих запросах через `Cookie`. **Session** — состояние или контекст пользователя, обычно поддерживаемый server/store и связанный с идентификатором сессии. Cookie часто несёт session ID, но cookie не равен всей сессии.

```http
Set-Cookie: session=synthetic-42; Path=/; Secure; HttpOnly; SameSite=Lax
```

- `Domain` и `Path` определяют область отправки по правилам cookie matching.
- `Secure` требует secure transport для отправки; `HttpOnly` скрывает cookie от обычного JavaScript API.
- `SameSite=Strict/Lax/None` регулирует отправку в cross-site контексте. `None` требует Secure в современных браузерах.
- `Expires`/`Max-Age` задаёт срок cookie; server session может истечь или быть отозвана раньше/позже.

Синтаксис и browser policy имеют нюансы: prefix `__Host-`, third-party cookie ограничения и partitioning зависят от требований и платформы. Cookie policy не заменяет CSRF защиту; HttpOnly снижает риск чтения через JS, но не предотвращает XSS-действия, а Secure не подтверждает бизнес-авторизацию.

## Проверки для AQA

Проверьте, что cookie создана только для ожидаемых host/path, Secure/HttpOnly/SameSite установлены согласно модели угроз, истечение корректно и после logout серверная session больше не даёт доступ. Сравните same-site и cross-site navigation/request, GET и POST, вкладки и свежий browser context. Используйте synthetic account.

Условие: пользователь видит экран входа после logout, но старый cookie отправляется снова и API возвращает 200. UI перехода не доказывает, что server session уничтожена. Проверьте повторный protected request и конечное состояние сессии; ожидаемый статус определяется API policy.

Network/HAR exports могут содержать cookies. Маскируйте их значение, оставляя атрибуты и факт наличия, необходимые для воспроизведения.

Источники: [RFC 6265 — HTTP State Management Mechanism](https://www.rfc-editor.org/rfc/rfc6265.html) · [MDN — Cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies).
