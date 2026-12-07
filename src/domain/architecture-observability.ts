export type LogLevel = 'INFO' | 'WARN' | 'ERROR'
export interface SyntheticLog { id: string; timestamp: string; service: string; level: LogLevel; traceId: string; message: string }
export interface SyntheticSpan { id: string; parentId: string | null; service: string; operation: string; durationMs: number; status: 'ok' | 'error'; traceId: string }
export const demoLogs: SyntheticLog[] = [
  { id: 'log-1', timestamp: '2026-12-06T10:00:01Z', service: 'gateway', level: 'INFO', traceId: 'trace-demo-42', message: 'Запрос перевода принят.' },
  { id: 'log-2', timestamp: '2026-12-06T10:00:02Z', service: 'transfer', level: 'INFO', traceId: 'trace-demo-42', message: 'Проверка лимита завершена.' },
  { id: 'log-3', timestamp: '2026-12-06T10:00:03Z', service: 'account', level: 'ERROR', traceId: 'trace-demo-42', message: 'Account dependency превысила timeout.' },
  { id: 'log-4', timestamp: '2026-12-06T10:01:10Z', service: 'history', level: 'WARN', traceId: 'trace-demo-42', message: 'Проекция истории ожидает событие перевода.' },
  { id: 'log-5', timestamp: '2026-12-06T10:02:01Z', service: 'gateway', level: 'INFO', traceId: 'trace-demo-77', message: 'Запрос баланса завершён.' },
]
export const demoSpans: SyntheticSpan[] = [
  { id: 'span-1', parentId: null, service: 'gateway', operation: 'POST /transfers', durationMs: 730, status: 'error', traceId: 'trace-demo-42' },
  { id: 'span-2', parentId: 'span-1', service: 'transfer', operation: 'createTransfer', durationMs: 690, status: 'error', traceId: 'trace-demo-42' },
  { id: 'span-3', parentId: 'span-2', service: 'account', operation: 'debitAndCredit', durationMs: 620, status: 'error', traceId: 'trace-demo-42' },
  { id: 'span-4', parentId: 'span-3', service: 'postgres', operation: 'transaction', durationMs: 510, status: 'ok', traceId: 'trace-demo-42' },
  { id: 'span-5', parentId: null, service: 'gateway', operation: 'GET /accounts/42', durationMs: 45, status: 'ok', traceId: 'trace-demo-77' },
]

export function filterSyntheticLogs(rows: SyntheticLog[], filters: { traceId: string; service: string; level: string; from: string; to: string }): SyntheticLog[] {
  return rows.filter((row) => {
    const time = row.timestamp.slice(11, 16)
    return (!filters.traceId || row.traceId.toLowerCase().includes(filters.traceId.toLowerCase()))
      && (filters.service === 'all' || row.service === filters.service)
      && (filters.level === 'all' || row.level === filters.level)
      && (!filters.from || time >= filters.from)
      && (!filters.to || time <= filters.to)
  })
}

export function traceSpans(rows: SyntheticSpan[], traceId: string): SyntheticSpan[] {
  const spans = rows.filter((row) => row.traceId === traceId)
  const ordered: SyntheticSpan[] = []
  const visit = (parentId: string | null) => {
    for (const span of spans.filter((item) => item.parentId === parentId)) {
      ordered.push(span)
      visit(span.id)
    }
  }
  visit(null)
  return ordered
}
