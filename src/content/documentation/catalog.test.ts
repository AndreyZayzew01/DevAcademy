import {resolveLessonForAudit} from '../load-material'
import { describe, expect, it } from 'vitest'
import { lessons, questions, tasks } from '../index'
import { documentationExamBank } from '../../study/DocumentationExam'

describe('Модуль тестовой документации', () => {
  const course = lessons.filter((lesson) => lesson.moduleId === 'm03')
  const ids = new Set(course.map((lesson) => lesson.id))

  it('содержит 18 последовательно опубликованных тем', async () => {
    expect(course.map((lesson) => lesson.id)).toEqual(Array.from({ length: 18 }, (_, index) => `doc${String(index + 1).padStart(2, '0')}`))
    expect(new Set(course.map((lesson) => lesson.topicId)).size).toBe(18)
    expect((await Promise.all(course.map(resolveLessonForAudit))).every((lesson) => lesson.markdown.trim().length > 0)).toBe(true)
  })

  it('содержит не менее 90 заданий и 90 вопросов, с минимум пятью каждого типа на тему', () => {
    const courseTasks = tasks.filter((task) => ids.has(task.lessonId))
    const courseQuestions = questions.filter((question) => ids.has(question.lessonId))
    expect(courseTasks.length).toBeGreaterThanOrEqual(90)
    expect(courseQuestions.length).toBeGreaterThanOrEqual(90)
    for (const lesson of course) {
      expect(courseTasks.filter((task) => task.lessonId === lesson.id).length, lesson.id).toBeGreaterThanOrEqual(5)
      expect(courseQuestions.filter((question) => question.lessonId === lesson.id).length, lesson.id).toBeGreaterThanOrEqual(5)
    }
  })

  it('не изменяет ранее опубликованные ID первого и второго модулей', () => {
    expect(lessons.some((lesson) => lesson.id === 'l02' && lesson.moduleId === 'm02')).toBe(true)
    expect(lessons.some((lesson) => lesson.id === 'td01' && lesson.moduleId === 'm02')).toBe(true)
    expect(lessons.some((lesson) => lesson.id === 'td15' && lesson.moduleId === 'm02')).toBe(true)
  })

  it('содержит не менее 40 объективных вопросов экзамена и пять частей', () => {
    const objective = documentationExamBank.filter(item => item.part === 'theory')
    expect(objective.length).toBeGreaterThanOrEqual(40)
    expect(new Set(documentationExamBank.map(item => item.part))).toEqual(new Set(['theory','practice','design','interview','automation']))
    expect(new Set(objective.map(item => item.id)).size).toBe(objective.length)
    expect(objective.every(item => item.options.length >= 3 && item.key && item.reference.trim())).toBe(true)
  })
})
