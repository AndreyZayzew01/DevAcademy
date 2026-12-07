export interface NetworkTransferInput {
  payloadBytes: number
  bandwidthMbps: number
  roundTripMs: number
  packetLossPercent: number
  seed: number
}

export interface NetworkTransferResult {
  packetCount: number
  lostAttempts: number
  deliveredPackets: number
  estimatedMs: number
  events: string[]
}

const MAX_EVENTS = 200

/** A bounded deterministic teaching model, not a TCP/Internet simulator. */
export function simulateNetworkTransfer(input: NetworkTransferInput): NetworkTransferResult {
  const payloadBytes = Math.max(0, Math.min(10_000_000, Math.floor(input.payloadBytes)))
  const bandwidthMbps = Math.max(0.01, Math.min(10_000, input.bandwidthMbps))
  const roundTripMs = Math.max(0, Math.min(60_000, input.roundTripMs))
  const loss = Math.max(0, Math.min(100, input.packetLossPercent)) / 100
  const packetCount = Math.max(1, Math.ceil(payloadBytes / 1200))
  let state = Math.abs(Math.trunc(input.seed)) % 2_147_483_647 || 1
  const events: string[] = []
  let lostAttempts = 0
  let failedPackets = 0
  for (let packet = 1; packet <= packetCount; packet += 1) {
    let delivered = false
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      state = (state * 48_271) % 2_147_483_647
      const dropped = state / 2_147_483_647 < loss
      if (dropped) {
        lostAttempts += 1
        if (events.length < MAX_EVENTS) events.push(`Пакет ${packet}: попытка ${attempt} потеряна в учебной модели.`)
      } else {
        delivered = true
        if (attempt > 1 && events.length < MAX_EVENTS) events.push(`Пакет ${packet}: доставлен после ${attempt - 1} повтора(ов).`)
        break
      }
    }
    if (!delivered) {
      failedPackets += 1
      if (events.length < MAX_EVENTS) events.push(`Пакет ${packet}: предел повторов модели достигнут; данные не доставлены.`)
    }
  }
  const deliveredPackets = packetCount - failedPackets
  const serializationMs = payloadBytes * 8 / (bandwidthMbps * 1000)
  const estimatedMs = Math.round(serializationMs + roundTripMs * (1 + lostAttempts / Math.max(1, packetCount)))
  return { packetCount, lostAttempts, deliveredPackets, estimatedMs, events: events.slice(-MAX_EVENTS) }
}

export interface PortService { protocol: 'TCP' | 'UDP'; port: number; name: string; healthy: boolean }
export function routeToPort(services: readonly PortService[], protocol: PortService['protocol'], port: number): PortService | null {
  return services.find((service) => service.protocol === protocol && service.port === Math.floor(port)) ?? null
}

export interface DnsRecord { address: string; ttlSeconds: number }
export interface DnsCacheEntry extends DnsRecord { remainingSeconds: number }
export interface DnsState { records: Record<string, DnsRecord>; cache: Record<string, DnsCacheEntry>; now: number; failMode: 'none' | 'nxdomain' | 'servfail' | 'timeout'; events: string[] }
export function createDnsState(): DnsState {
  return { records: { 'api.demo.test': { address: '192.0.2.10', ttlSeconds: 60 } }, cache: {}, now: 0, failMode: 'none', events: [] }
}
export function queryDns(state: DnsState, hostname: string): DnsState {
  const name = hostname.trim().toLowerCase().replace(/\.$/, '')
  const cached = state.cache[name]
  if (cached && cached.remainingSeconds > 0 && state.failMode === 'none') return { ...state, events: [...state.events.slice(-49), `Cache Hit: ${name} → ${cached.address} (${cached.remainingSeconds}s).`] }
  if (state.failMode !== 'none') return { ...state, events: [...state.events.slice(-49), `DNS ${state.failMode.toUpperCase()} для ${name}.`] }
  const record = state.records[name]
  if (!record) return { ...state, events: [...state.events.slice(-49), `NXDOMAIN: запись ${name} не найдена.`] }
  const cache = { ...state.cache, [name]: { ...record, remainingSeconds: record.ttlSeconds } }
  return { ...state, cache, events: [...state.events.slice(-49), `Cache Miss: ${name} → ${record.address}; кэш на ${record.ttlSeconds}s.`] }
}
export function setDnsRecord(state: DnsState, hostname: string, address: string, ttlSeconds: number): DnsState {
  const name = hostname.trim().toLowerCase().replace(/\.$/, '')
  if (!name || name.length > 253 || !address.trim() || address.length > 100) return { ...state, events: [...state.events.slice(-49), 'Некорректное имя или адрес записи.'] }
  const ttl = Math.max(1, Math.min(86_400, Math.floor(ttlSeconds)))
  return { ...state, records: { ...state.records, [name]: { address: address.trim(), ttlSeconds: ttl } }, events: [...state.events.slice(-49), `Запись ${name} обновлена; кэш не сброшен автоматически.`] }
}
export function tickDns(state: DnsState, seconds: number): DnsState {
  const delta = Math.max(0, Math.min(86_400, Math.floor(seconds)))
  const cache = Object.fromEntries(Object.entries(state.cache).flatMap(([name, entry]) => entry.remainingSeconds > delta ? [[name, { ...entry, remainingSeconds: entry.remainingSeconds - delta }]] : []))
  return { ...state, now: state.now + delta, cache, events: [...state.events.slice(-49), `Виртуальное время увеличено на ${delta}s.`] }
}
export function clearDnsCache(state: DnsState): DnsState { return { ...state, cache: {}, events: [...state.events.slice(-49), 'Локальный кэш модели очищен.'] } }

export type TcpState = 'closed' | 'syn-sent' | 'syn-received' | 'established' | 'fin-wait' | 'reset'
export interface TcpModel { state: TcpState; events: string[] }
export function createTcpModel(): TcpModel { return { state: 'closed', events: [] } }
export function advanceTcp(model: TcpModel, action: 'connect' | 'syn-ack' | 'ack' | 'finish' | 'fin-ack' | 'reset'): TcpModel {
  const transitions: Partial<Record<`${TcpState}:${typeof action}`, [TcpState, string]>> = {
    'closed:connect': ['syn-sent', 'Клиент отправил SYN.'],
    'syn-sent:syn-ack': ['syn-received', 'Получен SYN-ACK; клиент подтверждает ACK.'],
    'syn-received:ack': ['established', 'Соединение установлено на транспортном уровне.'],
    'established:finish': ['fin-wait', 'Сторона отправила FIN; закрывается её направление потока.'],
    'fin-wait:fin-ack': ['closed', 'Закрытие завершено согласно выбранному сценарию модели.'],
    'syn-sent:reset': ['reset', 'Получен/смоделирован RST.'],
    'syn-received:reset': ['reset', 'Получен/смоделирован RST.'],
    'established:reset': ['reset', 'Соединение сброшено; причина требует отдельной диагностики.'],
    'fin-wait:reset': ['reset', 'Соединение сброшено во время завершения.'],
  }
  const next = transitions[`${model.state}:${action}`]
  if (!next) return { ...model, events: [...model.events.slice(-49), `Переход ${action} недопустим для состояния ${model.state}.`] }
  return { state: next[0], events: [...model.events.slice(-49), next[1]] }
}
