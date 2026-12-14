import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { ExamAttempt } from '@/domain/assessment'
import { MemoryRouter } from 'react-router-dom'
import { useProgress } from '@/domain'
import { Result } from '@/widgets/exam-attempt'

beforeEach(() => useProgress.getState().reset())

it('отделяет процент объективной теории от самооценки открытого ответа и показывает критерии с нулём', () => {
  const exam: ExamAttempt = {
    id: 'attempt', moduleId: 'm02', at: '2026-12-06T00:00:00.000Z', submitted: '2026-12-06T00:10:00.000Z',
    items: [
      { id: 'theory', lessonId: 'td01', part: 'theory', prompt: 'Вопрос теории', options: ['A', 'B'], key: 'B', reference: 'Пояснение', criteria: [], followups: [], answer: 'A', points: null, correct: false },
      { id: 'practice', lessonId: 'td01', part: 'practice', prompt: 'Открытая задача', options: [], key: null, reference: 'Эталон', criteria: ['Условие обработано'], followups: [], answer: 'Мой план', points: [0, 0, 0, 0, 0], correct: null },
    ],
  }
  render(<MemoryRouter><Result exam={exam} /></MemoryRouter>)
  expect(screen.getByText('Объективно 0/1 · 0%')).toBeTruthy()
  expect(screen.getByText(/Самооценка открытых ответов/)).toBeTruthy()
  expect(screen.getByText(/Критерии, которым вы поставили 0/)).toBeTruthy()
  expect(screen.getByText('Открытая задача: Условие обработано')).toBeTruthy()
  expect(screen.getByText('Теория 0/1 · Самооценка 0/10 · Повторить тему')).toBeTruthy()
})
