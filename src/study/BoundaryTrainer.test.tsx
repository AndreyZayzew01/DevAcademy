import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { useProgress } from '../domain'
import { BoundaryTrainer } from './BoundaryTrainer'

beforeEach(() => useProgress.getState().reset())

it('сравнивает набор значений и сохраняет попытку для повторного открытия', () => {
  const first = render(<BoundaryTrainer />)
  expect(screen.getByRole('img', { name: /Числовая ось.*шаг 0.01/ })).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Значения через запятую'), { target: { value: '99.99, 100.00, 150000.00, 150000.01' } })
  fireEvent.click(screen.getByRole('button', { name: 'Проверить значения' }))
  expect(screen.getByText('Покрыто 4 из 4 значений')).toBeTruthy()
  expect(first.container.querySelectorAll('.boundary-axis-input')).toHaveLength(4)
  first.unmount()
  render(<BoundaryTrainer />)
  expect(screen.getByLabelText('Значения через запятую')).toHaveValue('99.99, 100.00, 150000.00, 150000.01')
})
