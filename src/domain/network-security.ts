export interface CookieModel { name: string; value: string; domain: string; path: string; secure: boolean; httpOnly: boolean; sameSite: 'Strict' | 'Lax' | 'None'; expiresAt: number | null }
export interface CookieRequest { host: string; path: string; secure: boolean; topLevelNavigation: boolean; crossSite: boolean; method: string; now: number }
export function cookieWouldBeSent(cookie: CookieModel, request: CookieRequest): boolean {
  if (!cookie.name || request.now > (cookie.expiresAt ?? Infinity)) return false
  const host = request.host.toLowerCase().replace(/\.$/, '')
  const domain = cookie.domain.toLowerCase().replace(/^\./, '').replace(/\.$/, '')
  if (!(host === domain || host.endsWith(`.${domain}`))) return false
  const cookiePath = cookie.path || '/'
  const pathMatches = request.path === cookiePath || request.path.startsWith(cookiePath.endsWith('/') ? cookiePath : `${cookiePath}/`)
  if (!pathMatches) return false
  if (cookie.secure && !request.secure) return false
  if (request.crossSite && cookie.sameSite === 'Strict') return false
  if (request.crossSite && cookie.sameSite === 'Lax' && !(request.topLevelNavigation && ['GET', 'HEAD'].includes(request.method.toUpperCase()))) return false
  return true
}

export interface AuthModel { accessToken: string | null; role: 'viewer' | 'operator' | null; expiresAt: number; now: number; events: string[] }
export function createAuthModel(): AuthModel { return { accessToken: null, role: null, expiresAt: 0, now: 0, events: [] } }
export function loginDemo(model: AuthModel, username: string, password: string): AuthModel {
  if (username !== 'qa.viewer' || password !== 'demo-only') return { ...model, accessToken: null, role: null, events: [...model.events.slice(-19), '401: synthetic credentials rejected.'] }
  return { ...model, accessToken: 'demo.access.token', role: 'viewer', expiresAt: model.now + 300, events: [...model.events.slice(-19), 'Учебная сессия открыта; access token истекает через 300 виртуальных секунд.'] }
}
export function tickAuth(model: AuthModel, seconds: number): AuthModel { return { ...model, now: model.now + Math.max(0, Math.min(86_400, Math.floor(seconds))), events: [...model.events.slice(-19), 'Виртуальное время продвинуто.'] } }
export function accessDemoResource(model: AuthModel, requiredRole: 'viewer' | 'operator'): { model: AuthModel; status: 200 | 401 | 403; message: string } {
  if (!model.accessToken || model.now >= model.expiresAt) return { model: { ...model, events: [...model.events.slice(-19), '401: требуется действительная authentication session.'] }, status: 401, message: 'Нет действительной сессии.' }
  if (requiredRole === 'operator' && model.role !== 'operator') return { model: { ...model, events: [...model.events.slice(-19), '403: роль не имеет требуемого разрешения.'] }, status: 403, message: 'Аутентификация пройдена, разрешения недостаточно.' }
  return { model: { ...model, events: [...model.events.slice(-19), 'Защищённый учебный ресурс возвращён.'] }, status: 200, message: 'Синтетический ресурс доступен.' }
}

export interface CorsPolicy { origins: string[]; methods: string[]; headers: string[]; allowCredentials: boolean }
export interface CorsRequest { origin: string; targetOrigin?: string; method: string; headers: string[]; credentials: boolean; preflight: boolean }
export interface CorsResult { allowed: boolean; status: 'same-origin' | 'preflight-ok' | 'preflight-denied' | 'simple-allowed' | 'simple-denied'; reason: string }
export function evaluateCors(policy: CorsPolicy, request: CorsRequest): CorsResult {
  if (request.targetOrigin && request.origin === request.targetOrigin) return { allowed: true, status: 'same-origin', reason: 'Same-origin policy не требует CORS для этого запроса.' }
  const originAllowed = policy.origins.includes('*') || policy.origins.includes(request.origin)
  const credentialsAllowed = !request.credentials || policy.allowCredentials && !policy.origins.includes('*')
  const methodAllowed = policy.methods.map((item) => item.toUpperCase()).includes(request.method.toUpperCase())
  const headersAllowed = request.headers.every((header) => policy.headers.some((item) => item.toLowerCase() === header.toLowerCase()))
  const allowed = originAllowed && credentialsAllowed && methodAllowed && (!request.preflight || headersAllowed)
  return { allowed, status: request.preflight ? allowed ? 'preflight-ok' : 'preflight-denied' : allowed ? 'simple-allowed' : 'simple-denied', reason: !originAllowed ? 'Origin не разрешён.' : !credentialsAllowed ? 'Credentials несовместимы с CORS policy.' : !methodAllowed ? 'Метод не разрешён.' : request.preflight && !headersAllowed ? 'Один или несколько request headers не разрешены.' : request.preflight ? 'Preflight policy разрешает такой запрос.' : 'CORS response policy разрешает чтение ответа браузером.' }
}

export function inspectJwtPayload(token: string): { valid: true; header: unknown; payload: unknown } | { valid: false; message: string } {
  if (token.length > 12_000) return { valid: false, message: 'Токен превышает ограничение 12 KB.' }
  const parts = token.split('.')
  if (parts.length !== 3) return { valid: false, message: 'JWT compact form должен содержать три сегмента.' }
  try {
    const decode = (part: string) => {
      const normalized = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
      return JSON.parse(decodeURIComponent(Array.from(atob(normalized), (char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''))) as unknown
    }
    return { valid: true, header: decode(parts[0]), payload: decode(parts[1]) }
  } catch { return { valid: false, message: 'Header или payload не являются корректным Base64URL JSON.' } }
}

export type TlsScenario = 'ok' | 'expired' | 'hostname-mismatch' | 'untrusted' | 'protocol-mismatch'
export function diagnoseTls(scenario: TlsScenario): { completed: boolean; label: string; events: string[] } {
  const events = ['ClientHello: запрошено имя api.demo.test.', 'ServerHello: выбран согласованный учебный вариант.', 'Сертификатная цепочка проверяется клиентом.']
  const labels: Record<TlsScenario, string> = { ok: 'Учебная проверка цепочки и имени прошла.', expired: 'Срок сертификата истёк; доверять соединению нельзя.', 'hostname-mismatch': 'Имя в сертификате не соответствует api.demo.test.', untrusted: 'Цепочка не ведёт к доверенному корню в модели.', 'protocol-mismatch': 'Нет общего набора параметров защищённого соединения.' }
  return { completed: scenario === 'ok', label: labels[scenario], events: scenario === 'ok' ? [...events, 'TLS завершён; теперь может начаться защищённый HTTP exchange.'] : [...events, 'Handshake остановлен; HTTP запрос этим сценарием не отправлялся.'] }
}
