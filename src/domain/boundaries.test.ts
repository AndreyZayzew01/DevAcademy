import { describe, expect, it } from 'vitest'
import { boundaryValues } from './boundaries'

describe('Анализ границ', () => {
  it('строит двухточечные границы включительного целого диапазона', () => {
    expect(boundaryValues({ min: '18', max: '65', step: '1', includeMin: true, includeMax: true }, 2))
      .toEqual(['17', '18', '65', '66'])
  })

  it('учитывает исключительные границы и дробную точность без IEEE 754', () => {
    expect(boundaryValues({ min: '0.10', max: '0.30', step: '0.01', includeMin: false, includeMax: false }, 3))
      .toEqual(['0.09', '0.10', '0.11', '0.29', '0.30', '0.31'])
  })

  it('удаляет пересечение соседних значений и отвергает несовместимый шаг', () => {
    expect(boundaryValues({ min: '1', max: '2', step: '1', includeMin: true, includeMax: true }, 3))
      .toEqual(['0', '1', '2', '3'])
    expect(() => boundaryValues({ min: '0.15', max: '1', step: '0.1', includeMin: true, includeMax: true }, 2)).toThrow()
  })
})
