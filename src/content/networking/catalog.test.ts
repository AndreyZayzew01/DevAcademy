import {resolveLessonForAudit} from '../load-material'
import { describe, expect, it } from 'vitest'
import { lessons, questions, tasks, topics } from './index'

describe('сетевой модуль — каталог A–H', () => {
  it('публикует по пять содержательных заданий и вопросов на каждую новую тему', async () => {
    expect(topics).toHaveLength(24)
    expect(lessons).toHaveLength(24)
    expect(new Set(lessons.map((item) => item.id)).size).toBe(24)
    expect((await Promise.all(lessons.map(resolveLessonForAudit))).every((item) => item.moduleId === 'm05' && item.markdown.length > 1500)).toBe(true)
    expect(tasks).toHaveLength(125)
    expect(questions).toHaveLength(125)
    expect(new Set(tasks.map((item) => item.id)).size).toBe(125)
    expect(new Set(questions.map((item) => item.id)).size).toBe(125)
    expect(tasks.every((item) => item.criteria.length >= 3 && item.solution.length > 100)).toBe(true)
    expect(questions.every((item) => item.answer.length > 80 && item.followups.length > 0)).toBe(true)
  })
})
