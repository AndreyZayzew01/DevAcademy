import type { HttpHeader } from './http'

export interface DiagnosticCase { id: string; title: string; evidence: string[]; options: { id: string; label: string }[]; correctId: string; explanation: string; nextStep: string }
export const diagnosticCases: DiagnosticCase[] = [
  { id: 'dns', title: 'Имя не разрешается', evidence: ['Browser сообщает ERR_NAME_NOT_RESOLVED.', 'HTTP status отсутствует.', 'URL host: api.demo.test'], options: [{ id: 'dns', label: 'DNS resolver/hostname' }, { id: 'tcp', label: 'TCP listener' }, { id: 'backend', label: 'Backend business logic' }], correctId: 'dns', explanation: 'HTTP запрос не подтверждён: сначала нужно получить пригодный адрес.', nextStep: 'Сверьте имя, resolver, локальные hosts и кэш на том же клиенте.' },
  { id: 'tcp-refused', title: 'Endpoint активно отказал', evidence: ['Connect к api.demo.test:8443 завершился ECONNREFUSED за 18 ms.', 'TLS не начался.', 'Другой порт на том же host отвечает.'], options: [{ id: 'tls', label: 'Сертификат TLS' }, { id: 'tcp', label: 'Listener/port/path' }, { id: 'http', label: 'HTTP route' }], correctId: 'tcp', explanation: 'Наблюдение находится на этапе transport connect; точная причина зависит от listener/topology/firewall.', nextStep: 'Проверьте address family, listener binding, port mapping и firewall.' },
  { id: 'tls-name', title: 'Имя не совпало с сертификатом', evidence: ['TCP connect успешен.', 'TLS error: hostname mismatch.', 'HTTP request/response отсутствуют.'], options: [{ id: 'dns', label: 'DNS TTL' }, { id: 'tls', label: 'TLS identity validation' }, { id: 'http', label: 'HTTP 404' }], correctId: 'tls', explanation: 'Канал не прошёл peer identity validation; HTTP status не получен.', nextStep: 'Сверьте URL hostname, SAN, SNI, цепочку доверия и тестовую среду.' },
  { id: 'cors', title: 'Browser заблокировал cross-origin доступ', evidence: ['OPTIONS вернул 204.', 'Access-Control-Allow-Headers не включает x-trace-id.', 'Console указывает CORS policy.'], options: [{ id: 'cors', label: 'CORS preflight policy' }, { id: 'dns', label: 'DNS resolution' }, { id: 'auth', label: 'JWT expiry' }], correctId: 'cors', explanation: 'Browser не получил разрешение на заявленный request header; actual request мог не уйти.', nextStep: 'Сопоставьте Access-Control-Request-Headers и Access-Control-Allow-Headers.' },
  { id: 'auth', title: 'Токен истёк', evidence: ['HTTP response 401.', 'Body code: token_expired.', 'TLS и request завершились.'], options: [{ id: 'auth', label: 'Authentication credential lifecycle' }, { id: 'tcp', label: 'TCP loss' }, { id: 'frontend', label: 'DNS lookup' }], correctId: 'auth', explanation: 'Получен прикладной HTTP ответ об истёкшем credential; сетевой запрос дошёл.', nextStep: 'Проверьте expiry/refresh flow synthetic token и отсутствие побочного эффекта.' },
  { id: 'cache', title: 'Отображено устаревшее значение', evidence: ['Response пришёл из memory cache.', 'Age 42, Cache-Control max-age=60.', 'API server данные обновлял 5 секунд назад.'], options: [{ id: 'backend', label: 'Backend недоступен' }, { id: 'cache', label: 'Freshness/cache invalidation contract' }, { id: 'tls', label: 'TLS handshake' }], correctId: 'cache', explanation: 'Наблюдение указывает на cache reuse, но ожидаемую свежесть задаёт требование и server policy.', nextStep: 'Сверьте validators, cache scope, invalidation и требуемый freshness SLA.' },
  { id: 'gateway', title: 'Upstream завершился по deadline', evidence: ['HTTP 504 от gateway.', 'Trace показывает долгий upstream span.', 'Client connection/TLS успешны.'], options: [{ id: 'gateway', label: 'Gateway/upstream timing boundary' }, { id: 'dns', label: 'DNS NXDOMAIN' }, { id: 'frontend', label: 'React render' }], correctId: 'gateway', explanation: 'HTTP ответ получен от gateway; span помогает локализовать медленный участок, но root cause ещё требует доказательства.', nextStep: 'Сопоставьте upstream timeout budget, dependency logs и correlation ID.' },
  { id: 'frontend', title: 'Исключение до сетевого вызова', evidence: ['Console TypeError на click handler.', 'После clearing Network и снятия filter request не появляется.', 'Другой UI route доступен.'], options: [{ id: 'frontend', label: 'Client-side handler/state' }, { id: 'backend', label: 'HTTP 500' }, { id: 'dns', label: 'DNS resolver' }], correctId: 'frontend', explanation: 'Есть наблюдаемое client exception до видимого network request; это не доказывает состояние backend.', nextStep: 'Проверьте stack, input и путь handler до API call.' },
  { id: 'http404', title: 'HTTP endpoint вернул 404', evidence: ['DNS/connect/TLS успешны.', 'GET /api/v2/report вернул HTTP 404.', 'Другой version path существует.'], options: [{ id: 'http', label: 'HTTP route/resource/contract' }, { id: 'tcp', label: 'Port refused' }, { id: 'dns', label: 'Name resolution' }], correctId: 'http', explanation: 'HTTP response получен; уточните route, resource ownership и версию API.', nextStep: 'Сверьте request URL/method с актуальной спецификацией и gateway routing.' },
]
export function scoreDiagnostic(caseId: string, selectedId: string): { valid: boolean; correct: boolean; explanation: string; nextStep: string } {
  const item = diagnosticCases.find((entry) => entry.id === caseId)
  if (!item) return { valid: false, correct: false, explanation: 'Диагностический кейс не найден.', nextStep: '' }
  return { valid: true, correct: selectedId === item.correctId, explanation: item.explanation, nextStep: item.nextStep }
}

export interface NetworkCapture { method: string; url: string; status: number | null; durationMs: number | null; requestHeaders: HttpHeader[]; responseHeaders: HttpHeader[] }
const secretHeader = /^(authorization|proxy-authorization|cookie|set-cookie|x-api-key)$/i
const secretQuery = /^(token|access_token|refresh_token|key|api_key|password|secret|authorization)$/i
function cleanHeaders(value: unknown): HttpHeader[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 100).flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as Record<string, unknown>
    if (typeof row.name !== 'string' || typeof row.value !== 'string') return []
    const name = row.name.slice(0, 200)
    return [{ name, value: secretHeader.test(name.trim()) ? '[REDACTED]' : row.value.slice(0, 4000) }]
  })
}
function redactUrl(input: string): string {
  try {
    const url = new URL(input)
    for (const key of [...url.searchParams.keys()]) if (secretQuery.test(key)) url.searchParams.set(key, '[REDACTED]')
    url.username = ''; url.password = ''
    return url.href.slice(0, 4000)
  } catch { return '[INVALID URL]' }
}
export function inspectNetworkCapture(input: string): { valid: true; requests: NetworkCapture[] } | { valid: false; message: string } {
  if (new TextEncoder().encode(input).length > 500_000) return { valid: false, message: 'Capture превышает ограничение 500 KB.' }
  let raw: unknown
  try { raw = JSON.parse(input) as unknown } catch { return { valid: false, message: 'Введите корректный JSON capture.' } }
  if (!raw || typeof raw !== 'object') return { valid: false, message: 'Capture должен быть JSON объектом.' }
  const entries = (raw as { requests?: unknown }).requests
  if (!Array.isArray(entries) || entries.length > 100) return { valid: false, message: 'Ожидается массив requests максимум из 100 записей.' }
  const requests = entries.flatMap((entry): NetworkCapture[] => {
    if (!entry || typeof entry !== 'object') return []
    const row = entry as Record<string, unknown>
    if (typeof row.method !== 'string' || typeof row.url !== 'string') return []
    const status = typeof row.status === 'number' && Number.isInteger(row.status) && row.status >= 100 && row.status <= 599 ? row.status : null
    const durationMs = typeof row.durationMs === 'number' && Number.isFinite(row.durationMs) ? Math.max(0, Math.min(3_600_000, row.durationMs)) : null
    return [{ method: row.method.toUpperCase().slice(0, 20), url: redactUrl(row.url), status, durationMs, requestHeaders: cleanHeaders(row.requestHeaders), responseHeaders: cleanHeaders(row.responseHeaders) }]
  })
  return { valid: true, requests }
}
