import { describe, expect, it } from 'vitest'
import { enumerateCombinations, pairCoverage, generatePairwise } from './combinations'

describe('Комбинаторное покрытие', () => {
  const parameters = [
    { name: 'browser', values: ['Chrome', 'Firefox'] },
    { name: 'os', values: ['Windows', 'Linux'] },
    { name: 'role', values: ['guest', 'admin'] },
  ]
  const valid = (row: Record<string, string>) => !(row.os === 'Linux' && row.role === 'admin')

  it('перечисляет только допустимые полные комбинации', () => {
    const rows = enumerateCombinations(parameters, valid)
    expect(rows).toHaveLength(6)
    expect(rows.every(valid)).toBe(true)
  })

  it('учитывает только достижимые пары и показывает отсутствующие', () => {
    const rows = enumerateCombinations(parameters, valid)
    const coverage = pairCoverage(parameters, rows.slice(0, 1), valid)
    expect(coverage.total).toBe(11)
    expect(coverage.covered).toBe(3)
    expect(coverage.missing).toHaveLength(8)
    expect(pairCoverage(parameters, rows, valid).missing).toEqual([])
  })

  it('отклоняет неполные, недопустимые и неизвестные значения', () => {
    expect(() => pairCoverage(parameters, [{ browser: 'Chrome', os: 'Linux', role: 'admin' }], valid)).toThrow()
    expect(() => pairCoverage(parameters, [{ browser: 'Safari', os: 'Linux', role: 'guest' }], valid)).toThrow()
    expect(() => pairCoverage(parameters, [{ browser: 'Chrome' }], valid)).toThrow()
  })

  it('создаёт допустимый набор со всеми достижимыми парами', () => {
    const generated = generatePairwise(parameters, valid)
    expect(generated.every(valid)).toBe(true)
    expect(pairCoverage(parameters, generated, valid).missing).toEqual([])
    expect(generated.length).toBeLessThanOrEqual(enumerateCombinations(parameters, valid).length)
  })
})
