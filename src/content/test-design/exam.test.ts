import { expect, it } from 'vitest'
import { designCases, designTheoryBank, drawDesignExam } from './exam'
import { lessons } from '../index'

it('формирует четыре части с разными темами и сохраняемыми ключами', () => {
  const course = lessons.filter((lesson) => lesson.moduleId === 'm02')
  expect(designTheoryBank.length).toBeGreaterThanOrEqual(40)
  for (let i = 0; i < 10; i++) {
    const attempt = drawDesignExam()
    const theory = attempt.filter((item) => item.part === 'theory')
    expect(theory).toHaveLength(20)
    expect(new Set(theory.map((item) => item.lessonId)).size).toBe(course.length)
    expect(attempt.filter((item) => item.part === 'practice')).toHaveLength(6)
    expect(attempt.filter((item) => item.part === 'design')).toHaveLength(6)
    expect(attempt.filter((item) => item.part === 'automation')).toHaveLength(3)
    expect(new Set(attempt.map((item) => item.id)).size).toBe(attempt.length)
    for (const item of theory) expect(item.options).toContain(item.key)
  }
  for (const item of designCases) expect(item.criteria).toHaveLength(5)
})
