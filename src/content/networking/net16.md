## Authentication устанавливает субъект, authorization — разрешения

**Authentication (аутентификация)** отвечает, какую идентичность подтверждает credential. **Authorization (авторизация)** решает, может ли этот субъект выполнить данное действие над ресурсом в текущем контексте. Успешный вход не равен доступу к каждому endpoint. HTTP 401 и 403 часто разделяют эти случаи, но сервис может скрывать существование ресурса или использовать другую contract policy.

**Basic** передаёт закодированную пару username/password и требует TLS; Base64 не шифрование. **Bearer token** даёт доступ тому, кто владеет его значением, поэтому token — секрет. Его нельзя помещать в URL/history/log; стандартный способ передачи в API часто `Authorization: Bearer …`, если таков контракт.

## JWT и OAuth/OIDC

**JWT (JSON Web Token)** — компактное представление claims. Частый формат JWS содержит Base64URL header, payload и signature; JWE использует encryption. Base64URL можно декодировать, поэтому JWT не обязательно скрывает данные. Доверенный server проверяет signature и ожидаемые `iss`, `aud`, `exp`, `nbf` и ключ/algorithm по профилю. Клиентский decoder не подтверждает claims и не должен авторизовать запрос по одному payload.

**OAuth 2.0** — framework делегированной авторизации доступа к protected resources. **OpenID Connect (OIDC)** добавляет identity layer поверх OAuth 2.0; ID Token и Access Token имеют разные назначения. Access token может быть opaque, а не JWT. Для public clients современные рекомендации предпочитают Authorization Code с PKCE; конкретный flow зависит от client type и IdP.

```diagram
User authenticates with identity provider
Client receives authorization result per selected flow
Client presents access token to resource server
Server validates token and requested permission
Server returns resource or denies access
Expired/revoked token requires contract-defined recovery
```

Проверяйте token expiry, rotation/revocation, wrong audience, role/scope, refresh race и absence of side effect при отказе. Не логируйте реальные credentials; учебный симулятор использует синтетическую роль и виртуальное время.

Источники: [RFC 7519 — JWT](https://www.rfc-editor.org/rfc/rfc7519.html) · [RFC 7515 — JWS](https://www.rfc-editor.org/rfc/rfc7515.html) · [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700.html) · [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html).
