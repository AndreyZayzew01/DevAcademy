## URL читается по компонентам

В логе видно `https://api.testing-bank.example:443/api/v1/transfers?status=completed&limit=20#history`. **URI (Uniform Resource Identifier)** — идентификатор ресурса. **URL (Uniform Resource Locator)** указывает способ доступа и адрес; **URN (Uniform Resource Name)** именует ресурс в заданном пространстве имён. Эти термины имеют точные значения в URL Standard; в бытовом веб-разговоре URL часто используют для абсолютного HTTP(S) адреса.

| Компонент | Значение в примере | Роль |
|---|---|---|
| Scheme | `https` | Схема/протокол обращения |
| Host | `api.testing-bank.example` | Имя узла, которое обычно разрешается через DNS |
| Port | `443` | Явно указанный TCP/transport endpoint; default HTTPS порт часто можно опустить |
| Path | `/api/v1/transfers` | Путь внутри адреса ресурса по соглашению API |
| Query | `status=completed&limit=20` | Параметры запроса, разделённые `&` |
| Fragment | `history` | Клиентская навигационная часть адреса |

**Origin** для web обычно состоит из scheme, host и effective port. Например, `http://api.example.test` и `https://api.example.test` — разные origin; `https` и порт 8443 также отличаются от default port.

## Path, query и encoding

`/accounts/42` содержит path segment; `?status=open` — query parameter. Значение этих компонентов определяет API contract. Один ключ может повторяться: `?tag=qa&tag=api`; `URLSearchParams.getAll('tag')` сохраняет оба, в отличие от одного `get()`.

**Percent-encoding** записывает байты некоторых символов через `%HH`, чтобы значение не спутали с разделителем. В JavaScript `encodeURIComponent` кодирует один компонент; `URL` и `URLSearchParams` безопаснее для сборки всей структуры. Правила для пробела могут отличаться между component encoding и `application/x-www-form-urlencoded`; не конкатенируйте необработанный пользовательский ввод.

Fragment `#history` обычно не отправляется HTTP серверу в request target. Браузер применяет его после получения ресурса к навигации документа; приложение может самостоятельно отправить соответствующее состояние отдельным API запросом.

```js
const url = new URL('https://api.testing-bank.example/api/v1/transfers')
url.searchParams.append('status', 'completed')
url.searchParams.append('tag', 'qa & api')
url.searchParams.getAll('tag') // ['qa & api']
```

**Практика.** Разберите query с одинаковыми ключами, кодируйте `A&B C`, сравните endpoint с разными origin и объясните, почему fragment не виден серверному access log.

Источник: [WHATWG URL Standard](https://url.spec.whatwg.org/) · [MDN — URL](https://developer.mozilla.org/en-US/docs/Web/API/URL).
