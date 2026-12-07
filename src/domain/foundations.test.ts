import { expect, it } from 'vitest'
import { createProgressStore, exportData } from './index'
import { drawExam } from '../content/foundations/exam'

it('выбирает 20 разных объективных вопросов с охватом всех тем и пять практических кейсов', () => {
  for (let i = 0; i < 10; i++) {
    const rows = drawExam()
    const theory = rows.filter((r) => r.part === 'theory')
    expect(theory).toHaveLength(20)
    expect(new Set(theory.map((r) => r.lessonId)).size).toBe(18)
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length)
    expect(rows.filter((r) => r.part === 'practice')).toHaveLength(5)
    expect(rows.filter((r) => r.part === 'interview').length).toBeGreaterThan(1)
  }
})
it('переносит записи первого формата и сохраняет отдельные попытки самооценки', () => {
  let raw: string | null = null
  const get = createProgressStore({
    read: () => raw,
    write: (t) => {
      raw = t
    },
    subscribe: () => () => {},
  }).getState
  get().saveNote('l01', 'Старый конспект')
  const { exams, scores, ...legacy } = get().data
  get().importData(JSON.stringify({ ...legacy, version: 1 }))
  expect(get().data.lessons.l01.note).toBe('Старый конспект')
  get().saveScore('f01-t3', 'Первый ответ', [2, 1, 0, 2, 1])
  get().saveScore('f01-t3', 'Второй ответ', [3, 2, 1, 2, 1])
  get().scheduleReview('l01')
  expect(get().data.lessons.l01.rating).toBe(0)
  expect(get().data.lessons.l01.nextReview).toBeTruthy()
  get().importData(exportData(get().data))
  expect(get().data.scores['f01-t3']).toHaveLength(2)
  expect(get().data.scores['f01-t3'][1].answer).toBe('Первый ответ')
})
