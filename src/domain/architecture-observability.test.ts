import { describe, expect, it } from 'vitest'
import { demoLogs, demoSpans, filterSyntheticLogs, traceSpans } from './architecture-observability'

describe('синтетическая модель traces и logs', () => {
  it('фильтрует события по trace ID, service, level и временной границе', () => {
    expect(filterSyntheticLogs(demoLogs, { traceId: 'trace-demo-42', service: 'all', level: 'all', from: '', to: '' })).toHaveLength(4)
    expect(filterSyntheticLogs(demoLogs, { traceId: '', service: 'account', level: 'ERROR', from: '10:00', to: '10:01' })).toHaveLength(1)
  })

  it('восстанавливает цепочку spans от root к зависимости', () => {
    expect(traceSpans(demoSpans, 'trace-demo-42').map((span) => span.id)).toEqual(['span-1', 'span-2', 'span-3', 'span-4'])
  })
})

it('arch21 distinguishes the failed transfer from an unrelated balance lookup', () => {
  const traceId = 'trace-demo-42'
  const filters = { traceId, service: 'all', level: 'all', from: '', to: '' }
  expect(filterSyntheticLogs(demoLogs, filters).map(row => row.service))
    .toEqual(['gateway', 'transfer', 'account', 'history'])
  expect(filterSyntheticLogs(demoLogs, { ...filters, level: 'ERROR' }).map(row => row.service))
    .toEqual(['account'])
  expect(filterSyntheticLogs(demoLogs, { ...filters, to: '10:00' })).toHaveLength(3)
  expect(traceSpans(demoSpans, traceId).map(s => [s.operation, s.durationMs, s.status])).toEqual([
    ['POST /transfers', 730, 'error'],
    ['createTransfer', 690, 'error'],
    ['debitAndCredit', 620, 'error'],
    ['transaction', 510, 'ok'],
  ])
  expect(traceSpans(demoSpans, 'trace-demo-77').map(s => [s.operation, s.durationMs, s.status]))
    .toEqual([['GET /accounts/42', 45, 'ok']])
})
