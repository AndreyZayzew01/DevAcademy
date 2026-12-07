import { describe, expect, it } from 'vitest'
import { evaluateTopology } from './architecture-topology'

describe('monolith and service topology model',()=>{
  it('keeps the lesson model deterministic and marks topology assumptions',()=>{
    expect(evaluateTopology('monolith','notification','catalog-read').status).toBe('failed')
    expect(evaluateTopology('services','notification','catalog-read').status).toBe('completed')
    expect(evaluateTopology('services','transfer','transfer-create').status).toBe('failed')
    expect(evaluateTopology('services','catalog','transfer-create').status).toBe('completed')
  })
})
