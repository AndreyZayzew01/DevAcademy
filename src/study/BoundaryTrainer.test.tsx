import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { useProgress } from '../domain'
import { BoundaryTrainer } from './BoundaryTrainer'

beforeEach(() => useProgress.getState().reset())

it('keeps the historical attempt and saves full-partition three-value coverage under a new ID',()=>{
 render(<BoundaryTrainer />)
 fireEvent.change(screen.getByLabelText('Значения через запятую'),{target:{value:'99.99,100.00,150000.00,150000.01'}})
 fireEvent.click(screen.getByRole('button',{name:'Проверить значения'}))
 const before=structuredClone(useProgress.getState().data.tasks['td-boundary-money'])
 fireEvent.change(screen.getByRole('combobox',{name:'Модель покрытия'}),{target:{value:'all-partitions'}})
 fireEvent.change(screen.getByRole('combobox',{name:'Метод'}),{target:{value:'3'}})
 fireEvent.change(screen.getByLabelText('Значения через запятую'),{target:{value:'99.98,99.99,100.00,100.01,149999.99,150000.00,150000.01,150000.02'}})
 fireEvent.click(screen.getByRole('button',{name:'Проверить значения'}))
 expect(screen.getByText('Покрыто 8 из 8 значений')).toBeTruthy()
 expect(useProgress.getState().data.tasks['td-boundary-money']).toEqual(before)
 expect(useProgress.getState().data.tasks['td-boundary-money-partitions-v1'].result).toBe('correct')
})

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
