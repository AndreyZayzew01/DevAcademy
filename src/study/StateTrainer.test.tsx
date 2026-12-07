import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { useProgress } from '../domain'
import { StateTrainer } from './StateTrainer'

beforeEach(() => useProgress.getState().reset())

it('фиксирует запрещённое событие, пройденные переходы и восстанавливает последовательность', () => {
  const first = render(<StateTrainer />)
  fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
  expect(screen.getByText(/Запрещено.*Создан/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
  fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить последовательность' }))
  expect(screen.getByText('Покрыто переходов: 2 из 6')).toBeTruthy()
  first.unmount()
  render(<StateTrainer />)
  expect(screen.getByText('Текущее состояние: Отменён')).toBeTruthy()
})
