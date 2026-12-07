import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { useProgress } from '../domain'
import { DecisionTrainer } from './DecisionTrainer'

beforeEach(() => useProgress.getState().reset())

it('проверяет правило с безразличным условием и сохраняет таблицу', () => {
  const first = render(<DecisionTrainer />)
  fireEvent.change(screen.getByLabelText('Авторизован, правило 1'), { target: { value: 'false' } })
  fireEvent.change(screen.getByLabelText('Код действует, правило 1'), { target: { value: 'any' } })
  fireEvent.click(screen.getByLabelText('Вход, правило 1'))
  fireEvent.click(screen.getByRole('button', { name: 'Проверить таблицу' }))
  expect(screen.getByText(/Не покрыто сочетаний: 2/)).toBeTruthy()
  first.unmount()
  render(<DecisionTrainer />)
  expect(screen.getByLabelText('Авторизован, правило 1')).toHaveValue('false')
})

it('добавляет условие и действие, позволяет объявить комбинацию невозможной', () => {
  render(<DecisionTrainer />)
  fireEvent.click(screen.getAllByLabelText('Эта комбинация невозможна')[0])
  expect(screen.getByText('Формально допустимых сочетаний: 3 из 4')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Новое условие'), { target: { value: 'Корзина выше порога' } })
  fireEvent.click(screen.getByRole('button', { name: 'Добавить условие' }))
  expect(screen.getByLabelText('Корзина выше порога, правило 1')).toBeTruthy()
  expect(screen.getByText('Формально допустимых сочетаний: 6 из 8')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Новое действие'), { target: { value: 'Записать аудит' } })
  fireEvent.click(screen.getByRole('button', { name: 'Добавить действие' }))
  expect(screen.getByLabelText('Записать аудит, правило 1')).toBeTruthy()
  expect(screen.getAllByLabelText('Эта комбинация невозможна')).toHaveLength(8)
  expect(screen.getAllByLabelText('Эта комбинация невозможна').filter((box) => (box as HTMLInputElement).checked)).toHaveLength(2)
})
