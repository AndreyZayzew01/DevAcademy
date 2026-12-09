import {resolveLessonForAudit} from '../load-material'
import { describe, expect, it } from 'vitest'
import { lessons, questions, tasks } from './index'

describe('каталог архитектуры', () => {
  it('публикует уроки с практикой, интервью и Markdown-источниками', async () => {
    expect(lessons).toHaveLength(24)
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length)
    expect((await Promise.all(lessons.map(resolveLessonForAudit))).every((lesson) => lesson.moduleId === 'm04' && lesson.markdown.length > 500)).toBe(true)
    expect(tasks).toHaveLength(120)
    expect(questions).toHaveLength(120)
    for (const lesson of await Promise.all(lessons.map(resolveLessonForAudit))) expect(lesson.markdown.length).toBeGreaterThan(500)
  })
})
