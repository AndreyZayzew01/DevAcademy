import { expect, it } from 'vitest'
import { assessPartitions } from './partitions'

const model = [
  { from: 0, to: 17, valid: false },
  { from: 18, to: 65, valid: true },
  { from: 66, to: 120, valid: false },
]
it('принимает корректное разбиение и допустимое дополнительное разделение', () => {
  const result = assessPartitions(model, [
    { from: 0, to: 17, valid: false, representative: 3 },
    { from: 18, to: 40, valid: true, representative: 18 },
    { from: 41, to: 65, valid: true, representative: 50 },
    { from: 66, to: 120, valid: false, representative: 70 },
  ])
  expect(result.gaps).toEqual([])
  expect(result.overlaps).toEqual([])
  expect(result.wrong).toEqual([])
  expect(result.missingRepresentatives).toEqual([])
})
it('обнаруживает пропуски, пересечение и неверную классификацию', () => {
  const result = assessPartitions(model, [
    { from: 0, to: 18, valid: false, representative: 2 },
    { from: 18, to: 65, valid: true, representative: 90 },
    { from: 67, to: 120, valid: false, representative: 70 },
  ])
  expect(result.gaps).toEqual([{ from: 66, to: 66 }])
  expect(result.overlaps).toEqual([{ from: 18, to: 18 }])
  expect(result.wrong).toEqual([{ from: 18, to: 18 }])
  expect(result.missingRepresentatives).toEqual([1])
})
it('отвергает диапазоны за областью модели и дробные границы', () => {
  expect(() => assessPartitions(model, [{ from: -1, to: 2, valid: false, representative: 0 }])).toThrow()
  expect(() => assessPartitions(model, [{ from: 1.5, to: 2, valid: false, representative: 2 }])).toThrow()
})
