import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { useProgress } from '../domain'
import { PairwiseTrainer } from './PairwiseTrainer'

beforeEach(() => useProgress.getState().reset())

it('генерирует допустимый набор и восстанавливает его после сохранения', () => {
  const first = render(<PairwiseTrainer />)
  fireEvent.click(screen.getByRole('button', { name: 'Сгенерировать набор' }))
  expect(screen.getByText('Покрыто пар: 11 из 11')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить набор' }))
  first.unmount()
  render(<PairwiseTrainer />)
  expect(screen.getByText('Покрыто пар: 11 из 11')).toBeTruthy()
})
