import { describe, expect, it } from 'vitest'
import { advanceRequest, calculateLatency, createCacheModel, createLoadBalancerModel, createRequestSimulation, diagnoseRequestFailure, readCacheModel, routeLoadBalancedRequest, tickCacheTtl, updateCacheDatabase, requestSteps } from './architecture'

describe('детерминированная учебная модель HTTP-пути', () => {
  it('проходит запрос и ответ шаг за шагом до завершения', () => {
    let state = createRequestSimulation()
    for (let i = 0; i < requestSteps.length; i += 1) state = advanceRequest(state)
    expect(state.outcome).toBe('completed')
    expect(state.events).toHaveLength(requestSteps.length)
    expect(advanceRequest(state)).toBe(state)
  })

  it('останавливает движение на выбранной границе и оставляет объяснение сбоя', () => {
    let state = createRequestSimulation('База данных')
    state = advanceRequest(state)
    state = advanceRequest(state)
    state = advanceRequest(state)
    state = advanceRequest(state)
    expect(state.outcome).toBe('failed')
    expect(state.events.at(-1)).toContain('База данных')
    expect(advanceRequest(state)).toBe(state)
  })

  it('предлагает диагностику, соответствующую выбранной границе', () => {
    expect(diagnoseRequestFailure('Frontend')).toContain('Console')
    expect(diagnoseRequestFailure('Backend')).toContain('контракт')
  })
})

describe('локальные модели инфраструктуры', () => {
  it('распределяет запросы round-robin и исключает нездоровые узлы', () => {
    let model = createLoadBalancerModel()
    model = routeLoadBalancedRequest(model)
    model = routeLoadBalancedRequest(model)
    model = routeLoadBalancedRequest(model)
    expect(model.history).toEqual(['Запрос назначен Backend A.', 'Запрос назначен Backend B.', 'Запрос назначен Backend C.'])
    model = { ...model, nodes: model.nodes.map((node) => node.id === 'B' ? { ...node, healthy: false } : node) }
    model = routeLoadBalancedRequest(model)
    expect(model.history.at(-1)).toBe('Запрос назначен Backend A.')
    model = { ...model, nodes: model.nodes.map((node) => ({ ...node, healthy: false })) }
    expect(routeLoadBalancedRequest(model).history.at(-1)).toContain('Нет здорового Backend')
  })

  it('моделирует cache miss, hit, инвалидацию и истечение TTL', () => {
    let model = readCacheModel(createCacheModel(2))
    expect(model.cacheValue).toBe(1000)
    model = readCacheModel(model)
    expect(model.history.at(-1)).toContain('Cache Hit')
    model = updateCacheDatabase(model, 800)
    expect(model.cacheValue).toBeNull()
    model = readCacheModel(model)
    expect(model.cacheValue).toBe(800)
    model = { ...model, invalidationEnabled: false }
    model = updateCacheDatabase(model, 500)
    expect(readCacheModel(model).cacheValue).toBe(800)
    model = tickCacheTtl(tickCacheTtl(model))
    expect(model.cacheValue).toBeNull()
    expect(readCacheModel(model).cacheValue).toBe(500)
  })

  it('рассчитывает последовательную сумму и параллельные группы', () => {
    expect(calculateLatency([35, 80, 115], [[35], [80, 115]])).toEqual({ sequentialMs: 230, parallelMs: 150 })
  })
})
