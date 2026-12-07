import { describe, expect, it } from 'vitest'
import { advanceTcp, clearDnsCache, createDnsState, createTcpModel, queryDns, routeToPort, setDnsRecord, simulateNetworkTransfer, tickDns } from './networking'

describe('ограниченные сетевые учебные модели', () => {
  it('воспроизводит передачу с фиксированным seed и ограничивает события', () => {
    const input = { payloadBytes: 6000, bandwidthMbps: 10, roundTripMs: 40, packetLossPercent: 30, seed: 42 }
    expect(simulateNetworkTransfer(input)).toEqual(simulateNetworkTransfer(input))
    const result = simulateNetworkTransfer({ ...input, payloadBytes: 10_000_000, packetLossPercent: 100 })
    expect(result.events.length).toBeLessThanOrEqual(200)
    expect(result.deliveredPackets).toBe(0)
  })

  it('направляет по протоколу и порту, а не по имени сервиса', () => {
    const services = [{ protocol: 'TCP' as const, port: 8080, name: 'API', healthy: true }]
    expect(routeToPort(services, 'TCP', 8080)?.name).toBe('API')
    expect(routeToPort(services, 'UDP', 8080)).toBeNull()
    expect(routeToPort(services, 'TCP', 443)).toBeNull()
  })

  it('моделирует DNS cache hit, TTL, обновление записи и очистку раздельно', () => {
    let state = createDnsState()
    state = queryDns(state, 'API.DEMO.TEST.')
    state = setDnsRecord(state, 'api.demo.test', '192.0.2.99', 30)
    expect(queryDns(state, 'api.demo.test').events.at(-1)).toContain('192.0.2.10')
    state = tickDns(state, 60)
    expect(queryDns(state, 'api.demo.test').events.at(-1)).toContain('192.0.2.99')
    state = clearDnsCache(state)
    expect(state.cache).toEqual({})
    expect(queryDns(state, 'missing.demo.test').events.at(-1)).toContain('NXDOMAIN')
  })

  it('разрешает только допустимые шаги TCP и не приравнивает handshake к HTTP', () => {
    let state = createTcpModel()
    state = advanceTcp(state, 'connect')
    state = advanceTcp(state, 'syn-ack')
    state = advanceTcp(state, 'ack')
    expect(state.state).toBe('established')
    expect(advanceTcp(state, 'ack').state).toBe('established')
    expect(advanceTcp(state, 'ack').events.at(-1)).toContain('недопустим')
  })
})
