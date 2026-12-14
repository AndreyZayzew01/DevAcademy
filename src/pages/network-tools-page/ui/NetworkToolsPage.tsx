import { Link } from 'react-router-dom'

const references = [
  ['Методы HTTP', 'GET/HEAD safe; PUT/DELETE idempotent по семантике; POST/PATCH зависят от контракта API.', 'https://www.rfc-editor.org/rfc/rfc9110.html#name-methods'],
  ['Классы HTTP-статусов', '1xx informational, 2xx success, 3xx redirection, 4xx client error, 5xx server error. Сам статус не объясняет root cause.', 'https://www.rfc-editor.org/rfc/rfc9110.html#name-status-codes'],
  ['Полезные заголовки', 'Content-Type описывает representation; Accept сообщает предпочтение клиента; Cache-Control задаёт директивы кэширования.', 'https://www.rfc-editor.org/rfc/rfc9110.html#name-fields'],
  ['CORS и Fetch', 'CORS — browser-mediated access policy для cross-origin Fetch; это не механизм аутентификации и не универсальный запрет server-to-server.', 'https://fetch.spec.whatwg.org/#http-cors-protocol'],
  ['Cookie attributes', 'Secure, HttpOnly, SameSite и Path влияют на отправку/доступ; не публикуйте реальные cookie в HAR и логах.', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies'],
  ['JWT и Base64URL', 'JWT claims могут быть читаемы после decode; декодирование не проверяет подпись и не подтверждает подлинность.', 'https://www.rfc-editor.org/rfc/rfc7519.html'],
  ['Playwright network', 'Ждите конкретный response до действия, проверяйте статус и UI отдельно; route mock подтверждает поведение UI на заданном ответе.', 'https://playwright.dev/docs/network'],
  ['Browser DevTools', 'Network показывает запросы и timing; Console — ошибки исполнения; Application — browser storage. Фильтры и выбранный frame влияют на evidence.', 'https://developer.chrome.com/docs/devtools/overview'],
]

const tools = [
  ['URL Parser и HTTP Request Builder', 'Разберите URL, повторяющиеся headers, JSON и соберите redacted preview без отправки запроса.', '/modules/m05/network-lab'],
  ['Network Inspector', 'Импортируйте ограниченный JSON capture; секретные заголовки и query-параметры маскируются до вывода.', '/modules/m05/network-lab'],
  ['Cookie / JWT / Auth', 'Проверьте synthetic cookie matching, session expiry, role gate и структуру JWT без внешнего IdP.', '/modules/m05/network-lab'],
  ['CORS / HTTP Cache', 'Изучите preflight policy, credentials, freshness, validators и условный ответ 304.', '/modules/m05/network-lab'],
  ['Диагностика', 'Сопоставьте сетевое evidence с вероятным слоем отказа и выберите следующий проверочный шаг.', '/modules/m05/network-lab'],
]

export function NetworkToolsPage() {
  return <main className="study study-stack"><Link className="study-link" to="/modules/m05">← Модуль «Сети, HTTP и клиент-серверное взаимодействие»</Link><header className="study-page-head"><span className="study-kicker">Справочники и локальные инструменты</span><h1>Сетевой инструментарий</h1><p>Краткие напоминания с первичными источниками и ссылки на интерактивные модели. Справочник помогает ориентироваться, но ожидаемое поведение конкретного API задаёт его контракт.</p></header><section className="study-card study-section"><h2>Справочники</h2><div className="qa-table-wrap"><table><thead><tr><th>Тема</th><th>Краткая шпаргалка</th><th>Источник</th></tr></thead><tbody>{references.map(([title,description,url])=><tr key={title}><th>{title}</th><td>{description}</td><td><a href={url} target="_blank" rel="noreferrer">Первоисточник</a></td></tr>)}</tbody></table></div></section><section className="study-card study-section"><h2>Инструменты Network Lab</h2><div className="module-destinations">{tools.map(([title,description,url])=><Link key={title} to={url}><small>{description}</small><strong>{title} →</strong></Link>)}</div></section><p className="study-small">Все модели используют синтетические данные. Network Lab не выполняет запросы, не декодирует HAR как полный стандартный формат и не хранит секреты.</p></main>
}
