import { describe, expect, it } from 'vitest'
import { assessTransitionSequences, assessTransitions } from './transitions'

describe('Переходы состояний', () => {
  const model = [
    { from: 'created', event: 'submit', to: 'pending' },
    { from: 'pending', event: 'accept', to: 'complete' },
    { from: 'pending', event: 'cancel', to: 'cancelled' },
  ]

  it('фиксирует фактический путь и покрытие переходов', () => {
    expect(assessTransitions(model, 'created', ['submit', 'accept'])).toEqual({
      state: 'complete', visited: [model[0], model[1]], missing: [model[2]], rejected: [],
    })
  })

  it('не меняет состояние при запрещённом событии и продолжает путь', () => {
    const result = assessTransitions(model, 'created', ['cancel', 'submit', 'cancel'])
    expect(result.rejected).toEqual([{ state: 'created', event: 'cancel' }])
    expect(result.state).toBe('cancelled')
  })

  it('отклоняет неоднозначную модель', () => {
    expect(() => assessTransitions([...model, { from: 'created', event: 'submit', to: 'cancelled' }], 'created', [])).toThrow()
  })

  it('объединяет покрытие нескольких независимых последовательностей', () => {
    const result = assessTransitionSequences(model, 'created', [['submit', 'accept'], ['submit', 'cancel']])
    expect(result.paths.map((path) => path.state)).toEqual(['complete', 'cancelled'])
    expect(result.visited).toHaveLength(3)
    expect(result.missing).toEqual([])
  })
})
