import { describe, expect, it } from 'vitest'
import { advanceCacheTime, changeCachedResource, createHttpCacheModel, createServerEventsModel, createWebhookModel, createWebSocketModel, deliverWebhook, fetchHttpCache, publishServerEvent, readServerEvents, websocketAction } from './network-protocols'

describe('HTTP cache and realtime teaching models', () => {
  it('models freshness, ETag revalidation, changed representation, and no-store', () => {
    let model = createHttpCacheModel()
    let result = fetchHttpCache(model); model = result.model
    expect(result.status).toBe(200)
    expect(fetchHttpCache(model).source).toBe('cache')
    model = advanceCacheTime(model, 31)
    result = fetchHttpCache(model); model = result.model
    expect(result.status).toBe(304)
    expect(result.requestHeader).toContain('If-None-Match')
    model = advanceCacheTime(changeCachedResource(model, '{"version":2}'), 31)
    result = fetchHttpCache(model)
    expect(result).toMatchObject({ status: 200, body: '{"version":2}', source: 'network' })
    model = { ...result.model, policy: 'no-store' }
    expect(fetchHttpCache(model).model.cachedBody).toBeNull()
  })
  it('enforces valid WebSocket lifecycle transitions', () => {
    let model = createWebSocketModel()
    model = websocketAction(model, 'connect'); model = websocketAction(model, 'accept'); model = websocketAction(model, 'send')
    expect(model).toMatchObject({ state: 'open', messages: 1 })
    expect(websocketAction(model, 'accept').state).toBe('open')
  })
  it('reconnects event stream by last seen event id and contrasts request counts', () => {
    let model = createServerEventsModel()
    model = publishServerEvent(model, 'transfer.updated')
    model = readServerEvents(model, 'sse')
    expect(model).toMatchObject({ received: 1, lastSeen: 1, requests: 1 })
    model = readServerEvents(model, 'polling')
    expect(model).toMatchObject({ received: 1, requests: 2 })
  })
  it('deduplicates webhook retry after a lost acknowledgement', () => {
    let model = deliverWebhook(createWebhookModel(), 'event-42', { handlerSucceeds: true, ackLostAfterCommit: true })
    model = deliverWebhook(model, 'event-42', { handlerSucceeds: true })
    expect(model).toMatchObject({ attempts: 2, effects: 1, duplicateDeliveries: 1 })
  })
})
