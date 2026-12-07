import { describe, expect, it } from 'vitest'
import { lessons, questions, tasks } from './index'

describe('каталог архитектуры', () => {
  it('публикует уроки с практикой, интервью и Markdown-источниками', () => {
    expect(lessons).toHaveLength(24)
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length)
    expect(lessons.every((lesson) => lesson.moduleId === 'm04' && lesson.markdown.length > 500)).toBe(true)
    expect(tasks).toHaveLength(120)
    expect(questions).toHaveLength(120)
    for (const lesson of lessons) expect(lesson.markdown.length).toBeGreaterThan(500)
  })
})
