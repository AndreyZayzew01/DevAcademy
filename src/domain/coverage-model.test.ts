import { expect, it } from 'vitest'
import { assessDeliveryCoverage, compareDeliveryCoverage } from './coverage-model'

it('считает покрытие инструкций и ветвей для фиксированной учебной модели', () => {
  expect(assessDeliveryCoverage([2999])).toMatchObject({ statements: 2, totalStatements: 3, branches: 1, totalBranches: 2 })
  expect(assessDeliveryCoverage([2999, 3000])).toMatchObject({ statements: 3, totalStatements: 3, branches: 2, totalBranches: 2 })
  expect(assessDeliveryCoverage([])).toMatchObject({ statements: 0, branches: 0 })
})

it('сравнивает покрытия двух независимых наборов входных значений', () => {
  expect(compareDeliveryCoverage([2999], [3000])).toMatchObject({
    first: { statements: 2, branches: 1, low: true, high: false },
    second: { statements: 2, branches: 1, low: false, high: true },
  })
})
