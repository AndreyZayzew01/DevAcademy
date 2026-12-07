import { describe, expect, it } from 'vitest'
import { assessDecisionTable } from './decision-table'

describe('Таблица решений', () => {
  const model = [
    { conditions: [false, false], actions: ['deny'] },
    { conditions: [false, true], actions: ['deny'] },
    { conditions: [true, false], actions: ['decline'] },
    { conditions: [true, true], actions: ['pay'] },
  ]

  it('раскрывает безразличные условия и находит пропущенные комбинации', () => {
    const result = assessDecisionTable(model, [{ conditions: [false, null], actions: ['deny'] }])
    expect(result.missing).toEqual([[true, false], [true, true]])
    expect(result.conflicts).toEqual([])
  })

  it('показывает неправильные действия и противоречащие правила', () => {
    const result = assessDecisionTable(model, [
      { conditions: [true, null], actions: ['pay'] },
      { conditions: [true, false], actions: ['decline'] },
    ])
    expect(result.wrong).toEqual([[true, false]])
    expect(result.conflicts).toEqual([[true, false]])
  })

  it('отвергает неизвестные и невозможные комбинации', () => {
    expect(() => assessDecisionTable(model.slice(1), [{ conditions: [false, null], actions: ['deny'] }])).toThrow()
    expect(() => assessDecisionTable(model, [{ conditions: [true], actions: ['pay'] }])).toThrow()
  })
})
