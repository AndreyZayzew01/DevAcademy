import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { useProgress } from '../domain'
import { PartitionTrainer } from './PartitionTrainer'

beforeEach(() => useProgress.getState().reset())
it('сохраняет разбиение и сообщает пропущенные интервалы', () => {
  const first = render(<PartitionTrainer />)
  fireEvent.change(screen.getByLabelText('От, класс 1'), { target: { value: '18' } })
  fireEvent.change(screen.getByLabelText('До, класс 1'), { target: { value: '65' } })
  fireEvent.change(screen.getByLabelText('Представитель, класс 1'), { target: { value: '30' } })
  fireEvent.change(screen.getByLabelText('Ожидаемый результат, класс 1'), { target: { value: 'Принять' } })
  fireEvent.click(screen.getByRole('button', { name: 'Проверить классы' }))
  expect(screen.getByText(/Не покрыто: 0–17; 66–120/)).toBeTruthy()
  first.unmount()
  render(<PartitionTrainer />)
  expect(screen.getByLabelText('Представитель, класс 1')).toHaveValue(30)
})
