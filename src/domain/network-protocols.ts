export interface HttpCacheModel {
  now: number; maxAge: number; policy: 'normal' | 'no-cache' | 'no-store';
  currentBody: string; currentEtag: string; cachedBody: string | null; cachedEtag: string | null; storedAt: number | null; events: string[]
}
export function createHttpCacheModel(): HttpCacheModel { return { now: 0, maxAge: 30, policy: 'normal', currentBody: '{"version":1,"balanceMinor":10000}', currentEtag: '"v1"', cachedBody: null, cachedEtag: null, storedAt: null, events: [] } }
export function advanceCacheTime(model: HttpCacheModel, seconds: number): HttpCacheModel { return { ...model, now: model.now + Math.max(0, Math.min(86_400, Math.floor(seconds))), events: [...model.events.slice(-19), 'Виртуальное время увеличено.'] } }
export function changeCachedResource(model: HttpCacheModel, body: string): HttpCacheModel { const version = Number(model.currentEtag.replace(/\D/g, '')) + 1 || 2; return { ...model, currentBody: body.slice(0, 20_000), currentEtag: `"v${version}"`, events: [...model.events.slice(-19), `Серверное представление обновлено: ETag ${`"v${version}"`}.`] } }
export function fetchHttpCache(model: HttpCacheModel): { model: HttpCacheModel; status: 200 | 304; body: string; source: 'cache' | 'network' | 'revalidated'; requestHeader: string | null } {
  const fresh = model.storedAt !== null && model.now - model.storedAt < model.maxAge
  if (model.policy === 'normal' && fresh && model.cachedBody !== null) return { model: { ...model, events: [...model.events.slice(-19), 'Cache Hit: свежая запись использована без network validation.'] }, status: 200, body: model.cachedBody, source: 'cache', requestHeader: null }
  const requestHeader = model.cachedEtag ? `If-None-Match: ${model.cachedEtag}` : null
  if (model.cachedBody !== null && model.cachedEtag === model.currentEtag && model.policy !== 'no-store') {
    return { model: { ...model, storedAt: model.now, events: [...model.events.slice(-19), '304 Not Modified: сохранённое представление переиспользовано.'] }, status: 304, body: model.cachedBody, source: 'revalidated', requestHeader }
  }
  const shouldStore = model.policy !== 'no-store'
  const next = { ...model, cachedBody: shouldStore ? model.currentBody : null, cachedEtag: shouldStore ? model.currentEtag : null, storedAt: shouldStore ? model.now : null, events: [...model.events.slice(-19), `200 OK: получено актуальное представление.${shouldStore ? ' Сохранено в кэш.' : ' Cache-Control no-store: не сохранено.'}`] }
  return { model: next, status: 200, body: model.currentBody, source: 'network', requestHeader }
}

export type WebSocketState = 'connecting' | 'open' | 'closing' | 'closed' | 'error'
export interface WebSocketModel { state: WebSocketState; messages: number; events: string[] }
export function createWebSocketModel(): WebSocketModel { return { state: 'closed', messages: 0, events: [] } }
export function websocketAction(model: WebSocketModel, action: 'connect' | 'accept' | 'send' | 'close' | 'closed' | 'fail'): WebSocketModel {
  const transitions: Partial<Record<`${WebSocketState}:${typeof action}`, [WebSocketState, string]>> = {
    'closed:connect': ['connecting', 'Client начал handshake.'], 'connecting:accept': ['open', 'Handshake принят, канал открыт.'],
    'connecting:fail': ['error', 'Handshake завершился ошибкой.'], 'open:send': ['open', 'Сообщение отправлено по открытому каналу.'],
    'open:close': ['closing', 'Запрошено штатное закрытие.'], 'closing:closed': ['closed', 'Peer подтвердил завершение канала.'],
    'open:fail': ['error', 'Соединение оборвано без штатного завершения.'],
  }
  const next = transitions[`${model.state}:${action}`]
  if (!next) return { ...model, events: [...model.events.slice(-19), `Действие ${action} недопустимо в состоянии ${model.state}.`] }
  return { state: next[0], messages: model.messages + (action === 'send' ? 1 : 0), events: [...model.events.slice(-19), next[1]] }
}

export interface SseEvent { id: number; data: string }
export interface ServerEventsModel { nextId: number; lastSeen: number; events: SseEvent[]; requests: number; received: number; mode: 'idle' | 'polling' | 'long-polling' | 'sse'; log: string[] }
export function createServerEventsModel(): ServerEventsModel { return { nextId: 1, lastSeen: 0, events: [], requests: 0, received: 0, mode: 'idle', log: [] } }
export function publishServerEvent(model: ServerEventsModel, data: string): ServerEventsModel { const event = { id: model.nextId, data: data.slice(0, 500) }; return { ...model, nextId: model.nextId + 1, events: [...model.events.slice(-49), event], log: [...model.log.slice(-19), `Опубликовано событие id=${event.id}.`] } }
export function readServerEvents(model: ServerEventsModel, mode: 'polling' | 'long-polling' | 'sse'): ServerEventsModel {
  const pending = model.events.filter((event) => event.id > model.lastSeen)
  const latest = pending.at(-1)?.id ?? model.lastSeen
  return { ...model, mode, requests: model.requests + 1, received: model.received + pending.length, lastSeen: latest, log: [...model.log.slice(-19), pending.length ? `${mode}: получено новых событий ${pending.length}.` : `${mode}: новых событий пока нет; один запрос учтён.`] }
}

export interface WebhookModel { processedIds: string[]; attempts: number; effects: number; duplicateDeliveries: number; events: string[] }
export function createWebhookModel(): WebhookModel { return { processedIds: [], attempts: 0, effects: 0, duplicateDeliveries: 0, events: [] } }
export function deliverWebhook(model: WebhookModel, eventId: string, options: { handlerSucceeds: boolean; ackLostAfterCommit?: boolean }): WebhookModel {
  const attempts = model.attempts + 1
  const duplicate = model.processedIds.includes(eventId)
  if (duplicate) return { ...model, attempts, duplicateDeliveries: model.duplicateDeliveries + 1, events: [...model.events.slice(-19), `Повтор event ${eventId} распознан; второй business effect не создан.`] }
  if (!options.handlerSucceeds) return { ...model, attempts, events: [...model.events.slice(-19), `Обработчик event ${eventId} завершился ошибкой; отправитель может повторить доставку.`] }
  const next = { ...model, attempts, processedIds: [...model.processedIds, eventId], effects: model.effects + 1, events: [...model.events.slice(-19), `Event ${eventId} обработан; создан один effect.`] }
  return options.ackLostAfterCommit ? { ...next, events: [...next.events.slice(-19), 'Acknowledgement потерян после commit; повтор всё ещё возможен.'] } : next
}
