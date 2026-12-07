export const httpMethods = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const
export type HttpMethod = typeof httpMethods[number]
export interface HttpHeader { name: string; value: string }
export interface HttpRequestDraft { method: string; url: string; headers: HttpHeader[]; body: string }
export interface ParsedUrl { href: string; scheme: string; host: string; port: string; path: string; query: string; fragment: string; requestTarget: string; origin: string }
const MAX_BODY = 1_000_000
const knownStatuses = new Set([100, 101, 102, 103, 200, 201, 202, 203, 204, 205, 206, 207, 208, 226, 300, 301, 302, 303, 304, 305, 307, 308, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 421, 422, 423, 424, 425, 426, 428, 429, 431, 451, 500, 501, 502, 503, 504, 505, 506, 507, 508, 510, 511])

export function parseHttpUrl(input: string): ParsedUrl | null {
  try {
    const url = new URL(input.trim())
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) return null
    return {
      href: url.href, scheme: url.protocol.slice(0, -1), host: url.hostname,
      port: url.port || (url.protocol === 'https:' ? '443 (default)' : '80 (default)'),
      path: url.pathname || '/', query: url.search, fragment: url.hash,
      requestTarget: `${url.pathname || '/'}${url.search}`, origin: url.origin,
    }
  } catch { return null }
}

export function getHeaderValues(headers: readonly HttpHeader[], name: string): string[] {
  const wanted = name.trim().toLowerCase()
  if (!wanted) return []
  return headers.filter((header) => header.name.trim().toLowerCase() === wanted).map((header) => header.value)
}

export function validateJsonBody(body: string): { valid: true; value: unknown } | { valid: false; message: string } {
  if (new TextEncoder().encode(body).length > MAX_BODY) return { valid: false, message: 'JSON превышает ограничение 1 MB.' }
  if (!body.trim()) return { valid: false, message: 'Введите JSON: пустое тело не является JSON документом.' }
  try { return { valid: true, value: JSON.parse(body) as unknown } }
  catch (error) { return { valid: false, message: `Некорректный JSON: ${error instanceof Error ? error.message : 'ошибка разбора'}` } }
}

export function buildHttpRequest(draft: HttpRequestDraft): { valid: true; preview: string; parsedUrl: ParsedUrl } | { valid: false; errors: string[] } {
  const errors: string[] = []
  const url = parseHttpUrl(draft.url)
  if (!url) errors.push('Укажите корректный абсолютный HTTP или HTTPS URL.')
  const method = draft.method.trim().toUpperCase()
  if (!httpMethods.includes(method as HttpMethod)) errors.push('Метод должен быть в локальном справочнике.')
  if (draft.body.length > MAX_BODY) errors.push('Body превышает ограничение 1 MB.')
  for (const header of draft.headers) {
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(header.name)) errors.push(`Некорректное имя header: ${header.name || '(пустое)'}.`)
    if (/[\r\n]/.test(header.value)) errors.push(`Header ${header.name} содержит недопустимый перевод строки.`)
  }
  const contentTypes = getHeaderValues(draft.headers, 'content-type').join(';').toLowerCase()
  if (contentTypes.includes('application/json') && draft.body.trim()) {
    const json = validateJsonBody(draft.body)
    if (!json.valid) errors.push(json.message)
  }
  if (errors.length || !url) return { valid: false, errors }
  const headerLines = draft.headers.map(({ name, value }) => `${name}: ${/^(authorization|cookie|set-cookie|proxy-authorization)$/i.test(name.trim()) ? '[СКРЫТО]' : value}`)
  const body = draft.body ? `\n\n${draft.body}` : ''
  return { valid: true, parsedUrl: url, preview: `${method} ${url.requestTarget} HTTP (учебное представление)\nHost: ${url.host}${url.port.includes('default') ? '' : `:${url.port}`}${headerLines.length ? `\n${headerLines.join('\n')}` : ''}${body}` }
}

export function inspectStatus(code: number): { valid: boolean; category: string; known: boolean; label: string } {
  const valid = Number.isInteger(code) && code >= 100 && code <= 599
  if (!valid) return { valid: false, category: 'Некорректный код', known: false, label: 'Введите целое число 100–599.' }
  const category = `${Math.floor(code / 100)}xx`
  const labels: Record<string, string> = { '1xx': 'Informational — промежуточная информация', '2xx': 'Success — успешный результат метода', '3xx': 'Redirection — требуется/возможна навигация', '4xx': 'Client error — запрос отклонён в контексте сервера', '5xx': 'Server error — сервер/шлюз не смог обработать запрос' }
  return { valid: true, category, known: knownStatuses.has(code), label: `${labels[category] ?? 'Неизвестный класс'}. ${knownStatuses.has(code) ? `Код ${code} есть в локальном справочнике.` : `Код ${code} не найден в локальном кратком справочнике; сохраните его и сверяйте с IANA/API contract.`}` }
}
