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
