import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { TaskWork } from '@/widgets/task'
import { Interview } from '@/widgets/interview'
import { Markdown } from '@/shared/markdown'
import { lessons, questions, tasks } from '@/content'
import { useProgress } from '@/domain'
import { LessonPage } from '@/pages/lesson'
import { QuestionsPage } from '@/pages/library'

beforeEach(() => useProgress.getState().reset())
afterEach(cleanup)

describe('Практикум', () => {
  it('открывает эталон открытой задачи только после сохранения решения', () => {
    const task = tasks.find((item) => !item.expected && !['single', 'multiple'].includes(item.kind))!
    render(<TaskWork task={task} />)
    expect(screen.queryByText('Эталонное решение')).toBeNull()
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Мой разбор и проверяемые условия' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить решение' }))
    fireEvent.click(screen.getByRole('button', { name: 'Сверить с эталоном' }))
    for (const criterion of task.criteria) {
      fireEvent.click(screen.getByRole('checkbox', { name: criterion }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Завершить самопроверку' }))
    expect(useProgress.getState().data.tasks[task.id].result).toBe('self-checked')
  })

  it('сохраняет реальный результат проверки выбранного варианта', () => {
    const task = tasks.find((item) => item.kind === 'single')!
    render(<TaskWork task={task} />)
    fireEvent.click(screen.getByLabelText(task.correct![0]))
    fireEvent.click(screen.getByRole('button', { name: 'Проверить ответ' }))
    expect(useProgress.getState().data.tasks[task.id].result).toBe('correct')
  })
})

describe('Собеседование', () => {
  it('до конца тренировки скрывает эталон, затем сохраняет оценённые ответы в историю', async () => {
    render(
      <MemoryRouter>
        <Interview />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText('Количество вопросов'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Начать собеседование' }))
    await screen.findByLabelText('Ваш ответ')
    const question = questions.find((item) => screen.queryByRole('heading', { name: item.title }))!
    expect(screen.queryByText(question.answer)).toBeNull()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Объясню на примере из проекта' } })
    fireEvent.click(screen.getByRole('button', { name: 'Завершить ответы' }))
    expect(screen.getByText('Эталонный ответ')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Самооценка ответа'), { target: { value: '4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить результат' }))
    const latest = useProgress
      .getState()
      .data.interviews.find((item) =>
        item.entries.some((entry) => entry.id === question.id && entry.level === 4),
      )
    expect(latest?.entries[0].answer).toBe('Объясню на примере из проекта')
  })
})

describe('Учебный Markdown', () => {
  it('показывает этапы схемы и игнорирует необработанный HTML', () => {
    render(<Markdown value={'```diagram\nКлиент\nСервис\n```\n\n<img src=x onerror=alert(1) />'} />)
    expect(
      within(screen.getByRole('list', { name: 'Этапы схемы' })).getAllByRole('listitem'),
    ).toHaveLength(2)
    expect(screen.queryByRole('img')).toBeNull()
  })
})

describe('Навигация и прогресс', () => {
  it('открывает заметки по ссылке, сохраняет конспект и меняет отметки независимо от самооценки', async () => {
    const lesson = lessons[0]
    const show = () =>
      render(
        <MemoryRouter initialEntries={['/lessons/' + lesson.id + '?tab=notes']}>
          <Routes>
            <Route path="/lessons/:id" element={<LessonPage />} />
          </Routes>
        </MemoryRouter>,
      )
    const first = show()
    fireEvent.change(await screen.findByLabelText('Ваш конспект'), {
      target: { value: 'Проверить расчёт на границе доставки.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить заметку' }))
    fireEvent.click(screen.getByLabelText('Теория изучена'))
    fireEvent.change(screen.getByLabelText('Самооценка знаний'), { target: { value: '3' } })
    expect(useProgress.getState().data.lessons[lesson.id].flags.practice).toBe(false)
    first.unmount()
    show()
    expect(await screen.findByLabelText('Ваш конспект')).toHaveValue('Проверить расчёт на границе доставки.')
    expect(screen.getByLabelText('Теория изучена')).toBeChecked()
    fireEvent.click(screen.getByLabelText('Теория изучена'))
    expect(useProgress.getState().data.lessons[lesson.id].rating).toBe(3)
  })

  it('фильтрует вопросы и выбирает случайный вопрос только среди совпадений', async () => {
    const question = questions[0]
    render(
      <MemoryRouter initialEntries={['/questions']}>
        <QuestionsPage />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText('Поиск вопросов'), { target: { value: question.title } })
    expect(screen.getByText('Найдено вопросов — 1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Случайный вопрос' }))
    expect(await screen.findByRole('heading', { name: question.title })).toBeTruthy()
    expect(screen.queryByText('Эталонный ответ')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Добавить в избранное — ' + question.title }))
    expect(useProgress.getState().data.favorites).toContain(question.id)
  })
})
