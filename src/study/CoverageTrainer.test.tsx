import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { useProgress } from '../domain'
import { CoverageTrainer } from './CoverageTrainer'

beforeEach(() => useProgress.getState().reset())
it('сравнивает два набора, показывает пропущенные ветви и сохраняет входы', () => {
  const first = render(<CoverageTrainer />)
  fireEvent.change(screen.getByLabelText('Набор A, суммы через запятую'), { target: { value: '2999' } })
  fireEvent.change(screen.getByLabelText('Набор B, суммы через запятую'), { target: { value: '3000' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сравнить покрытие' }))
  expect(screen.getAllByText('Покрытие ветвей: 1 из 2')).toHaveLength(2)
  expect(screen.getByText('Не пройдены ветви: сумма от 3000')).toBeTruthy()
  first.unmount()
  render(<CoverageTrainer />)
  expect(screen.getByLabelText('Набор A, суммы через запятую')).toHaveValue('2999')
  expect(screen.getByLabelText('Набор B, суммы через запятую')).toHaveValue('3000')
})
