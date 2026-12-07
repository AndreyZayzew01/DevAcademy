export const requestComponents = ['Frontend', 'Сеть', 'Backend', 'База данных'] as const
export type RequestComponent = (typeof requestComponents)[number]
export type RequestOutcome = 'ready' | 'running' | 'completed' | 'failed'

export interface RequestSimulation {
  step: number
  outcome: RequestOutcome
  failureAt: RequestComponent | null
  events: string[]
}

export const requestSteps: { component: RequestComponent; label: string }[] = [
  { component: 'Frontend', label: 'Frontend формирует запрос входа' },
  { component: 'Сеть', label: 'Запрос проходит учебную сетевую границу' },
  { component: 'Backend', label: 'Backend проверяет контракт и правило входа' },
  { component: 'База данных', label: 'Хранилище возвращает состояние учебной учётной записи' },
  { component: 'Backend', label: 'Backend формирует ответ по учебному контракту' },
  { component: 'Frontend', label: 'Frontend обновляет состояние интерфейса' },
]

export function createRequestSimulation(failureAt: RequestComponent | null = null): RequestSimulation {
  return { step: 0, outcome: 'ready', failureAt, events: [] }
}

export function advanceRequest(state: RequestSimulation): RequestSimulation {
  if (state.outcome === 'completed' || state.outcome === 'failed') return state
  const current = requestSteps[state.step]
  if (!current) return { ...state, outcome: 'completed' }
  const events = [...state.events, current.label]
  if (state.failureAt === current.component) {
    events.push(`Сбой смоделирован в компоненте «${current.component}». Сетевой запрос не выполнялся.`)
    return { ...state, outcome: 'failed', events }
  }
  const step = state.step + 1
  return { ...state, step, outcome: step === requestSteps.length ? 'completed' : 'running', events }
}

export function diagnoseRequestFailure(component: RequestComponent): string {
  const advice: Record<RequestComponent, string> = {
    Frontend: 'Проверьте Console, обработчик действия и сформированные данные.',
    'Сеть': 'Сопоставьте время, доступность соединения и сетевую ошибку в DevTools.',
    Backend: 'Сверьте контракт, серверные логи и идентификатор запроса.',
    'База данных': 'Сверьте безопасные серверные свидетельства, состояние записи и доступность хранилища.',
  }
  return advice[component]
}

export interface BackendInstance { id: string; healthy: boolean; requests: number }
export interface LoadBalancerModel { algorithm: 'round-robin' | 'least-requests'; cursor: number; nodes: BackendInstance[]; history: string[] }

export function createLoadBalancerModel(): LoadBalancerModel {
  return { algorithm: 'round-robin', cursor: 0, nodes: ['A', 'B', 'C'].map((id) => ({ id, healthy: true, requests: 0 })), history: [] }
}

export function routeLoadBalancedRequest(state: LoadBalancerModel): LoadBalancerModel {
  const healthy = state.nodes.filter((node) => node.healthy)
  if (!healthy.length) return { ...state, history: [...state.history, 'Нет здорового Backend: запрос не распределён.'] }
  let selected: BackendInstance | undefined
  if (state.algorithm === 'least-requests') {
    selected = [...healthy].sort((a, b) => a.requests - b.requests || a.id.localeCompare(b.id))[0]
  } else {
    for (let offset = 0; offset < state.nodes.length; offset += 1) {
      const index = (state.cursor + offset) % state.nodes.length
      if (state.nodes[index].healthy) {
        selected = state.nodes[index]
        state = { ...state, cursor: (index + 1) % state.nodes.length }
        break
      }
    }
  }
  if (!selected) return state
  return {
    ...state,
    nodes: state.nodes.map((node) => node.id === selected!.id ? { ...node, requests: node.requests + 1 } : node),
    history: [...state.history, `Запрос назначен Backend ${selected.id}.`],
  }
}

export interface CacheModel {
  databaseValue: number
  cacheValue: number | null
  ttl: number
  remainingTtl: number
  redisAvailable: boolean
  invalidationEnabled: boolean
  history: string[]
}

export function createCacheModel(ttl = 3): CacheModel {
  return { databaseValue: 1000, cacheValue: null, ttl, remainingTtl: 0, redisAvailable: true, invalidationEnabled: true, history: [] }
}

export function readCacheModel(state: CacheModel): CacheModel {
  if (!state.redisAvailable) return { ...state, history: [...state.history, `Redis недоступен; источник данных содержит ${state.databaseValue}.`] }
  if (state.cacheValue !== null && state.remainingTtl > 0) return { ...state, history: [...state.history, `Cache Hit: возвращено ${state.cacheValue}.`] }
  return { ...state, cacheValue: state.databaseValue, remainingTtl: state.ttl, history: [...state.history, `Cache Miss: загружено ${state.databaseValue} из базы и сохранено на ${state.ttl} шаг(а).`] }
}

export function updateCacheDatabase(state: CacheModel, value: number): CacheModel {
  const invalidated = state.invalidationEnabled && state.redisAvailable
  return {
    ...state,
    databaseValue: value,
    cacheValue: invalidated ? null : state.cacheValue,
    remainingTtl: invalidated ? 0 : state.remainingTtl,
    history: [...state.history, `База изменена: ${value}.${invalidated ? ' Кэш инвалидирован.' : ' Инвалидация не настроена.'}`],
  }
}

export function tickCacheTtl(state: CacheModel): CacheModel {
  const remainingTtl = Math.max(0, state.remainingTtl - 1)
  return { ...state, remainingTtl, ...(remainingTtl === 0 ? { cacheValue: null } : {}) }
}

export function calculateLatency(sequential: number[], parallelGroups: number[][]): { sequentialMs: number; parallelMs: number } {
  return {
    sequentialMs: sequential.reduce((sum, value) => sum + Math.max(0, value), 0),
    parallelMs: parallelGroups.reduce((sum, group) => sum + Math.max(0, ...group), 0),
  }
}
